import {
  getProviderPreset,
  type AiCallRequest,
  type AiCallResponse,
  type AiModelOption,
  type FetchProviderModelsRequest,
  type FetchProviderModelsResponse,
  type FocusWebAiTabRequest,
  type LocalBridgeRequest,
  type LocalBridgeResponse,
  type OpenOrFocusWebAiRequest,
  type OpenOrFocusWebAiResponse,
  type PollWebAiStatusResponse,
  type ReadLatestWebAiReplyRequest,
} from '../types/ai';
import type { GitHubRequest, GitHubResponse } from '../types/github';
import {
  DEFAULT_LIVE_CLOUD_URL,
  type LiveCloudRequest,
  type LiveCloudResponse,
} from '../types/live-cloud';

const LOCAL_BRIDGE_URL = 'http://127.0.0.1:4173';

// Persist Web AI tab & conversation thread URL across extension reloads / service worker restarts
const WEB_SESSIONS_KEY = 'lensp_web_sessions_v1';
const projectWebTabMap = new Map<string, number>();

interface SavedWebSession {
  tabId?: number;
  threadUrl?: string;
  updatedAt: number;
}

async function loadWebSessions(): Promise<Record<string, SavedWebSession>> {
  try {
    const res = await chrome.storage.local.get(WEB_SESSIONS_KEY);
    return (res[WEB_SESSIONS_KEY] as Record<string, SavedWebSession>) ?? {};
  } catch {
    return {};
  }
}

async function saveWebSession(mapKey: string, patch: Partial<SavedWebSession>): Promise<void> {
  try {
    const all = await loadWebSessions();
    all[mapKey] = {
      ...(all[mapKey] ?? { updatedAt: Date.now() }),
      ...patch,
      updatedAt: Date.now(),
    };
    await chrome.storage.local.set({ [WEB_SESSIONS_KEY]: all });
  } catch {
    // Ignore storage errors
  }
}

function waitForTabComplete(tabId: number, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      chrome.tabs.onUpdated.removeListener(onUpdated);
      clearTimeout(timer);
      resolve();
    };
    const onUpdated = (updatedId: number, info: chrome.tabs.TabChangeInfo) => {
      if (updatedId === tabId && info.status === 'complete') {
        finish();
      }
    };
    const timer = setTimeout(finish, timeoutMs);
    chrome.tabs.onUpdated.addListener(onUpdated);
    void chrome.tabs.get(tabId).then((tab) => {
      if (tab.status === 'complete') finish();
    }).catch(finish);
  });
}

/** Fills the prompt box and clicks Send immediately (non-blocking — no timeout!). Returns baseline count for polling. */
function injectAndSendWebPrompt(
  targetId: string,
  promptText: string,
  autoSubmit: boolean,
): Promise<{
  sent: boolean;
  initialResponseCount: number;
  prevLastText: string;
}> {
  return new Promise((resolve) => {
    const inputSelectorsByTarget: Record<string, string[]> = {
      gemini: [
        'rich-textarea .ql-editor[contenteditable="true"]',
        'div.ql-editor[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea',
      ],
      chatgpt: [
        '#prompt-textarea',
        'div[contenteditable="true"][id="prompt-textarea"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea',
      ],
      claude: [
        'div.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea',
      ],
      deepseek: ['textarea', 'div[contenteditable="true"]'],
      grok: ['textarea', 'div.ProseMirror[contenteditable="true"]', 'div[contenteditable="true"]'],
      qwen: ['textarea', 'div[contenteditable="true"]'],
    };

    const sendSelectorsByTarget: Record<string, string[]> = {
      gemini: [
        'button.send-button:not([disabled])',
        'button[aria-label*="Send"]:not([disabled])',
        'button[aria-label*="Gửi"]:not([disabled])',
        'button[mattooltip*="Send"]:not([disabled])',
        'button[mattooltip*="Gửi"]:not([disabled])',
      ],
      chatgpt: [
        'button[data-testid="send-button"]:not([disabled])',
        'button[aria-label*="Send"]:not([disabled])',
        'button[aria-label*="Gửi"]:not([disabled])',
      ],
      claude: [
        'button[aria-label*="Send"]:not([disabled])',
        'button[aria-label*="Gửi"]:not([disabled])',
      ],
      deepseek: [
        'div[role="button"][aria-disabled="false"]',
        'button[aria-label*="Send"]:not([disabled])',
        'button[type="submit"]:not([disabled])',
      ],
      grok: [
        'button[type="submit"]:not([disabled])',
        'button[aria-label*="Send"]:not([disabled])',
      ],
      qwen: [
        'button[type="submit"]:not([disabled])',
        'button[aria-label*="Send"]:not([disabled])',
      ],
    };

    const responseContainerSelectorsByTarget: Record<string, string[]> = {
      gemini: ['model-response', '.response-container', 'message-content'],
      chatgpt: ['[data-message-author-role="assistant"]'],
      claude: ['.font-claude-response', '.font-claude-message', '[data-test-render-count]'],
      deepseek: ['.ds-markdown', '.markdown-body'],
      grok: ['.message-bubble', '.response-content-markdown'],
      qwen: ['.response-message-content', '.markdown-body'],
    };

    const findVisible = (selectors: string[]): HTMLElement | null => {
      for (const sel of selectors) {
        const nodes = document.querySelectorAll<HTMLElement>(sel);
        for (const el of nodes) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) return el;
        }
      }
      return null;
    };

    const getBaseline = (): { count: number; lastText: string } => {
      const sels = responseContainerSelectorsByTarget[targetId] ?? ['.markdown', '.markdown-body'];
      for (const sel of sels) {
        const nodes = Array.from(document.querySelectorAll<HTMLElement>(sel));
        if (nodes.length > 0) {
          const last = nodes[nodes.length - 1];
          return {
            count: nodes.length,
            lastText: (last.innerText || last.textContent || '').trim().slice(0, 200),
          };
        }
      }
      return { count: 0, lastText: '' };
    };

    const inputSelectors = inputSelectorsByTarget[targetId] ?? [
      'div[contenteditable="true"][role="textbox"]',
      'textarea',
    ];
    const sendSelectors = sendSelectorsByTarget[targetId] ?? [
      'button[type="submit"]:not([disabled])',
      'button[aria-label*="Send"]:not([disabled])',
      'button[aria-label*="Gửi"]:not([disabled])',
    ];

    let attempts = 0;
    const maxAttempts = 30;

    const tryFill = () => {
      const editor = findVisible(inputSelectors);
      if (!editor) {
        attempts += 1;
        if (attempts < maxAttempts) {
          setTimeout(tryFill, 300);
        } else {
          resolve({ sent: false, initialResponseCount: 0, prevLastText: '' });
        }
        return;
      }

      const baseline = getBaseline();
      editor.focus();

      if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
        const proto =
          editor instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) {
          setter.call(editor, promptText);
        } else {
          editor.value = promptText;
        }
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        editor.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(editor);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        const inserted = document.execCommand('insertText', false, promptText);
        if (!inserted || !(editor.textContent ?? '').trim()) {
          editor.textContent = promptText;
          editor.dispatchEvent(
            new InputEvent('input', {
              bubbles: true,
              inputType: 'insertText',
              data: promptText,
            }),
          );
        }
      }

      if (!autoSubmit) {
        resolve({
          sent: true,
          initialResponseCount: baseline.count,
          prevLastText: baseline.lastText,
        });
        return;
      }

      let sendAttempts = 0;
      const trySend = () => {
        const sendBtn = findVisible(sendSelectors);
        if (sendBtn && sendBtn.getAttribute('aria-disabled') !== 'true') {
          sendBtn.click();
          resolve({
            sent: true,
            initialResponseCount: baseline.count,
            prevLastText: baseline.lastText,
          });
          return;
        }
        sendAttempts += 1;
        if (sendAttempts < 10) {
          setTimeout(trySend, 250);
        } else {
          editor.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'Enter',
              code: 'Enter',
              keyCode: 13,
              which: 13,
              bubbles: true,
              cancelable: true,
            }),
          );
          resolve({
            sent: true,
            initialResponseCount: baseline.count,
            prevLastText: baseline.lastText,
          });
        }
      };

      setTimeout(trySend, 350);
    };

    tryFill();
  });
}

/** Fast (<50ms) non-blocking snapshot of the background Web AI tab for unlimited polling */
function readLatestWebReplyInTab(targetId: string): {
  streaming: boolean;
  responseCount: number;
  replyText?: string;
  replyImages?: string[];
  replyCodeBlocks?: { lang: string; code: string }[];
} {
  const selectorsByTarget: Record<string, string[]> = {
    gemini: ['model-response', '.response-container', 'message-content'],
    chatgpt: ['[data-message-author-role="assistant"]'],
    claude: ['.font-claude-response', '.font-claude-message', '[data-test-render-count]'],
    deepseek: ['.ds-markdown', '.markdown-body'],
    grok: ['.message-bubble', '.response-content-markdown'],
    qwen: ['.response-message-content', '.markdown-body'],
  };
  const streaming = Boolean(
    document.querySelector(
      'button[aria-label*="Stop"], button[aria-label*="Dừng"], button[data-testid="stop-button"], .stop-icon',
    ),
  );
  const sels = selectorsByTarget[targetId] ?? ['.markdown', '.markdown-body'];
  let nodes: HTMLElement[] = [];
  for (const sel of sels) {
    const found = Array.from(document.querySelectorAll<HTMLElement>(sel));
    if (found.length > 0) {
      nodes = found;
      break;
    }
  }
  if (nodes.length === 0) return { streaming, responseCount: 0 };
  const latest = nodes[nodes.length - 1];

  const codeBlocks: { lang: string; code: string }[] = [];
  const seen = new Set<string>();
  for (const pre of Array.from(latest.querySelectorAll<HTMLElement>('pre'))) {
    const codeEl = pre.querySelector('code') ?? pre;
    const code = (codeEl.innerText || codeEl.textContent || '').trim();
    if (code.length < 20 || seen.has(code)) continue;
    seen.add(code);
    const cls = `${codeEl.className || ''} ${pre.className || ''}`;
    const headerLang =
      pre
        .closest('code-block, .code-block, .code-block-decoration')
        ?.querySelector('.code-block-decoration span, .language-name, span')
        ?.textContent?.trim()
        .toLowerCase() ?? '';
    const lang = (cls.match(/language-([a-zA-Z0-9_-]+)/)?.[1] || headerLang || 'tsx')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toLowerCase();
    codeBlocks.push({ lang: lang || 'tsx', code });
  }

  const images: string[] = [];
  for (const img of Array.from(latest.querySelectorAll<HTMLImageElement>('img'))) {
    if (!img.complete || img.naturalWidth < 120 || img.naturalHeight < 120) continue;
    const src = img.currentSrc || img.src;
    if (!src || src.startsWith('data:image/svg')) continue;
    try {
      const maxW = 960;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        images.push(canvas.toDataURL('image/jpeg', 0.86));
        continue;
      }
    } catch {
      // Fallback
    }
    images.push(src);
  }

  const md = latest.querySelector<HTMLElement>('.markdown, message-content, .markdown-body') ?? latest;
  const clone = md.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('pre, code-block, .code-block, .code-block-decoration').forEach((n) => n.remove());
  const replyText = (clone.innerText || clone.textContent || '').replace(/\n{3,}/g, '\n\n').trim();

  return {
    streaming,
    responseCount: nodes.length,
    replyText: replyText || undefined,
    replyImages: images.length > 0 ? images : undefined,
    replyCodeBlocks: codeBlocks.length > 0 ? codeBlocks : undefined,
  };
}

async function readLatestWebAiReply(
  req: ReadLatestWebAiReplyRequest,
): Promise<PollWebAiStatusResponse> {
  const mapKey = `${req.siteKey}::${req.targetId}`;
  const sessions = await loadWebSessions();
  const tabId = projectWebTabMap.get(mapKey) ?? sessions[mapKey]?.tabId;
  if (tabId === undefined) {
    return { ok: false, error: 'No open AI tab found for this project.' };
  }
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab.url) {
      await saveWebSession(mapKey, { tabId, threadUrl: tab.url });
    }
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: readLatestWebReplyInTab,
      args: [req.targetId],
    });
    const resVal = results?.[0]?.result as
      | {
          streaming?: boolean;
          responseCount?: number;
          replyText?: string;
          replyImages?: string[];
          replyCodeBlocks?: { lang: string; code: string }[];
        }
      | undefined;
    return {
      ok: true,
      streaming: Boolean(resVal?.streaming),
      responseCount: resVal?.responseCount ?? 0,
      replyText: resVal?.replyText,
      replyImages: resVal?.replyImages,
      replyCodeBlocks: resVal?.replyCodeBlocks,
      tabUrl: tab.url,
    };
  } catch {
    return { ok: false, error: 'Could not read content from AI tab.' };
  }
}

async function focusWebAiTab(req: FocusWebAiTabRequest): Promise<{ ok: boolean }> {
  const mapKey = `${req.siteKey}::${req.targetId}`;
  const rememberedTabId = projectWebTabMap.get(mapKey);
  if (rememberedTabId !== undefined) {
    try {
      const existing = await chrome.tabs.get(rememberedTabId);
      if (existing?.id) {
        await chrome.tabs.update(existing.id, { active: true });
        if (existing.windowId !== undefined) {
          await chrome.windows.update(existing.windowId, { focused: true });
        }
        return { ok: true };
      }
    } catch {
      projectWebTabMap.delete(mapKey);
    }
  }
  const created = await chrome.tabs.create({ url: req.fallbackUrl, active: true });
  if (created.id !== undefined) {
    projectWebTabMap.set(mapKey, created.id);
  }
  return { ok: true };
}

async function refocusHostWindow(hostWindowId?: number): Promise<void> {
  if (hostWindowId === undefined) return;
  try {
    await chrome.windows.update(hostWindowId, { focused: true });
    // On Windows, newly spawned popups can briefly grab z-order right after creation
    setTimeout(() => {
      void chrome.windows.update(hostWindowId, { focused: true }).catch(() => {});
    }, 120);
  } catch {
    // Ignore if host window closed
  }
}

async function createHiddenBehindPopup(
  source: { tabId?: number; url?: string },
  hostWindowId?: number,
): Promise<chrome.windows.Window | undefined> {
  let left: number | undefined;
  let top: number | undefined;
  if (hostWindowId !== undefined) {
    try {
      const hostWin = await chrome.windows.get(hostWindowId);
      if (typeof hostWin.left === 'number' && typeof hostWin.top === 'number') {
        left = Math.max(0, hostWin.left + 80);
        top = Math.max(0, hostWin.top + 80);
      }
    } catch {
      // Ignore host bounds lookup failure
    }
  }
  const win = await chrome.windows.create({
    ...source,
    type: 'popup',
    focused: false,
    width: 440,
    height: 620,
    ...(left !== undefined && top !== undefined ? { left, top } : {}),
  });
  await refocusHostWindow(hostWindowId);
  return win;
}

async function openOrFocusWebAiTab(
  req: OpenOrFocusWebAiRequest,
  senderWindowId?: number,
): Promise<OpenOrFocusWebAiResponse> {
  const mapKey = `${req.siteKey}::${req.targetId}`;
  const sessions = await loadWebSessions();
  const savedSession = sessions[mapKey];
  const rememberedTabId = projectWebTabMap.get(mapKey) ?? savedSession?.tabId;
  const runInBackground = Boolean(req.background);

  let hostWindowId = senderWindowId;
  if (runInBackground && hostWindowId === undefined) {
    try {
      const lastWin = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
      hostWindowId = lastWin?.id;
    } catch {
      // Ignore
    }
  }

  let targetTabId: number | undefined;
  let reusedTab = false;
  let tabUrl: string | undefined;

  // 1. Reuse remembered tab ID (survives extension reload via chrome.storage.local)
  if (rememberedTabId !== undefined) {
    try {
      const existing = await chrome.tabs.get(rememberedTabId);
      if (existing?.id) {
        if (!runInBackground) {
          await chrome.tabs.update(existing.id, { active: true });
          if (existing.windowId !== undefined) {
            await chrome.windows.update(existing.windowId, { focused: true });
          }
        } else if (!existing.active) {
          // Unfreeze throttled background tab by moving it into a popup tucked behind the host window
          try {
            await createHiddenBehindPopup({ tabId: existing.id }, hostWindowId);
          } catch {
            // Fallback: keep in place
          }
        } else if (existing.windowId !== undefined && existing.windowId !== hostWindowId) {
          // If user minimized the popup earlier, restore it behind the host window so Chrome unfreezes it
          try {
            const existingWin = await chrome.windows.get(existing.windowId);
            if (existingWin.state === 'minimized') {
              await chrome.windows.update(existing.windowId, { state: 'normal', focused: false });
              await refocusHostWindow(hostWindowId);
            }
          } catch {
            // Ignore
          }
        }
        projectWebTabMap.set(mapKey, existing.id);
        targetTabId = existing.id;
        reusedTab = true;
        tabUrl = existing.url;
      }
    } catch {
      projectWebTabMap.delete(mapKey);
    }
  }

  // 2. Match saved conversation thread URL or user-linked URL across currently open tabs
  const preferredThreadUrl = req.linkedWebChatUrl?.trim() || savedSession?.threadUrl;
  if (targetTabId === undefined && preferredThreadUrl) {
    try {
      const tabs = await chrome.tabs.query({});
      const match = tabs.find((t) => t.url && t.url.startsWith(preferredThreadUrl));
      if (match?.id) {
        projectWebTabMap.set(mapKey, match.id);
        if (!runInBackground) {
          await chrome.tabs.update(match.id, { active: true });
          if (match.windowId !== undefined) {
            await chrome.windows.update(match.windowId, { focused: true });
          }
        } else if (!match.active) {
          try {
            await createHiddenBehindPopup({ tabId: match.id }, hostWindowId);
          } catch {
            // Fallback
          }
        }
        targetTabId = match.id;
        reusedTab = true;
        tabUrl = match.url;
      }
    } catch {
      // Ignore query failures
    }
  }

  // 3. Otherwise open ONE clean tab — when runInBackground=true, use a popup tucked behind the host window
  // so Chrome keeps document.visibilityState === 'visible' and NEVER freezes Gemini/ChatGPT!
  if (targetTabId === undefined) {
    try {
      const urlToOpen = preferredThreadUrl || req.launchUrl;
      if (runInBackground) {
        const win = await createHiddenBehindPopup({ url: urlToOpen }, hostWindowId);
        const popupTab = win?.tabs?.[0];
        if (popupTab?.id !== undefined) {
          projectWebTabMap.set(mapKey, popupTab.id);
          targetTabId = popupTab.id;
          tabUrl = urlToOpen;
        }
      } else {
        const created = await chrome.tabs.create({ url: urlToOpen, active: true });
        if (created.id !== undefined) {
          projectWebTabMap.set(mapKey, created.id);
          targetTabId = created.id;
          tabUrl = urlToOpen;
        }
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not open AI tab.',
      };
    }
  }

  // 4. Auto-fill & auto-send immediately (non-blocking — FloatingApp polls without any timeout limit!)
  let autoSent = false;
  let initialResponseCount = 0;
  let prevLastText = '';
  if (targetTabId !== undefined && req.promptText?.trim()) {
    try {
      if (!reusedTab) {
        await waitForTabComplete(targetTabId);
      }
      const results = await chrome.scripting.executeScript({
        target: { tabId: targetTabId },
        func: injectAndSendWebPrompt,
        args: [req.targetId, req.promptText, Boolean(req.autoSubmit)],
      });
      const resVal = results?.[0]?.result as
        | { sent?: boolean; initialResponseCount?: number; prevLastText?: string }
        | undefined;
      autoSent = Boolean(resVal?.sent);
      initialResponseCount = resVal?.initialResponseCount ?? 0;
      prevLastText = resVal?.prevLastText ?? '';
    } catch {
      autoSent = false;
    }
  }

  // 5. Persist the tabId & conversation URL so reloads resume the SAME thread
  if (targetTabId !== undefined) {
    try {
      const updatedTab = await chrome.tabs.get(targetTabId);
      if (updatedTab.url) {
        tabUrl = updatedTab.url;
        await saveWebSession(mapKey, { tabId: targetTabId, threadUrl: updatedTab.url });
      }
    } catch {
      await saveWebSession(mapKey, { tabId: targetTabId });
    }
  }

  return { ok: true, reusedTab, autoSent, initialResponseCount, prevLastText, tabUrl };
}

async function handleBridgeRequest(req: LocalBridgeRequest): Promise<LocalBridgeResponse> {
  try {
    if (req.type === 'BRIDGE_HEALTH') {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/health`);
      if (!res.ok) return { ok: false, error: `Bridge error (${res.status})` };
      return (await res.json()) as LocalBridgeResponse;
    }
    if (req.type === 'BRIDGE_READ_FILE') {
      const res = await fetch(
        `${LOCAL_BRIDGE_URL}/file?path=${encodeURIComponent(req.filePath)}`,
      );
      return (await res.json()) as LocalBridgeResponse;
    }
    if (req.type === 'BRIDGE_WRITE_FILE') {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/write-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: req.filePath, content: req.content }),
      });
      return (await res.json()) as LocalBridgeResponse;
    }
    if (req.type === 'BRIDGE_SAVE_IMAGE') {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/save-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: req.dataUrl, filename: req.filename }),
      });
      return (await res.json()) as LocalBridgeResponse;
    }
    if (req.type === 'BRIDGE_UNDO') {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/undo`, { method: 'POST' });
      return (await res.json()) as LocalBridgeResponse;
    }
    if (req.type === 'BRIDGE_APPLY_PROMPT') {
      const res = await fetch(`${LOCAL_BRIDGE_URL}/apply-prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: req.prompt,
          aiConfig: req.aiConfig,
          targetFile: req.targetFile,
        }),
      });
      return (await res.json()) as LocalBridgeResponse;
    }
    return { ok: false, error: 'Unsupported bridge command' };
  } catch {
    return {
      ok: false,
      error: 'LensP Local Bridge is not running on port 4173.',
    };
  }
}

function extractRemainingPct(headers: Headers): number | undefined {
  const pairs: [string, string][] = [
    ['x-ratelimit-remaining-requests', 'x-ratelimit-limit-requests'],
    ['anthropic-ratelimit-requests-remaining', 'anthropic-ratelimit-requests-limit'],
  ];
  for (const [remKey, limKey] of pairs) {
    const rem = Number.parseFloat(headers.get(remKey) ?? '');
    const lim = Number.parseFloat(headers.get(limKey) ?? '');
    if (Number.isFinite(rem) && Number.isFinite(lim) && lim > 0) {
      return Math.max(0, Math.min(100, Math.round((rem / lim) * 100)));
    }
  }
  return undefined;
}

async function callAiProvider(req: AiCallRequest): Promise<AiCallResponse> {
  const { config, systemPrompt, userPrompt, history = [] } = req;
  const preset = getProviderPreset(config.provider);
  const model = config.model.trim() || preset.defaultModel;
  const apiKey = config.apiKey.trim();
  const effort = config.thinkingEffort || 'medium';

  if (!apiKey) {
    return { ok: false, error: 'Missing API Key for AI provider.' };
  }

  const recentHistory = history.slice(-12);

  try {
    // 1. Google Gemini API (supports multi-turn contents & Gemini 2.5 thinkingBudget)
    if (config.provider === 'gemini') {
      const url = `${preset.endpoint}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const contents = [
        ...recentHistory.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: userPrompt }] },
      ];
      const body: Record<string, unknown> = {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
      };
      if (model.includes('2.5')) {
        const thinkingBudget = effort === 'low' ? 0 : effort === 'high' ? 4096 : 1024;
        body.generationConfig = { thinkingConfig: { thinkingBudget } };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const remainingPct = extractRemainingPct(res.headers);
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        error?: { message?: string };
      };
      if (!res.ok) {
        return { ok: false, error: data.error?.message || `Gemini API error (${res.status})` };
      }
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() || '';
      return { ok: true, text: text || '(No content returned from AI)', model, remainingPct };
    }

    // 2. Anthropic Claude API (supports multi-turn messages)
    if (config.provider === 'claude') {
      const messages = [
        ...recentHistory.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: userPrompt },
      ];
      const res = await fetch(preset.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: effort === 'high' ? 4096 : 2048,
          system: systemPrompt,
          messages,
        }),
      });
      const remainingPct = extractRemainingPct(res.headers);
      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
        error?: { message?: string };
      };
      if (!res.ok) {
        return { ok: false, error: data.error?.message || `Claude API error (${res.status})` };
      }
      const text =
        data.content
          ?.filter((b) => b.type === 'text')
          .map((b) => b.text ?? '')
          .join('\n')
          .trim() || '';
      return { ok: true, text: text || '(No content returned from AI)', model, remainingPct };
    }

    // 3. OpenAI-Compatible APIs (OpenAI, DeepSeek, Grok, Qwen, OpenRouter, Custom)
    const endpoint =
      config.provider === 'custom' && config.customEndpoint?.trim()
        ? config.customEndpoint.trim()
        : preset.endpoint;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userPrompt },
    ];

    const payload: Record<string, unknown> = { model, messages };
    if (/^(o1|o3)|reasoner|r1/i.test(model)) {
      payload.reasoning_effort = effort;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });
    const remainingPct = extractRemainingPct(res.headers);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        error: data.error?.message || `${preset.name} API error (${res.status})`,
      };
    }
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    return { ok: true, text: text || '(No content returned from AI)', model, remainingPct };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error connecting to AI provider.';
    return { ok: false, error: message };
  }
}

async function fetchProviderModels(
  req: FetchProviderModelsRequest,
): Promise<FetchProviderModelsResponse> {
  const apiKey = req.apiKey?.trim();
  const preset = getProviderPreset(req.provider);

  try {
    // 1. Gemini live /v1beta/models
    if (req.provider === 'gemini' && apiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (!res.ok) return { ok: false, error: `Gemini models error (${res.status})` };
      const data = (await res.json()) as {
        models?: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[];
      };
      const models: AiModelOption[] = (data.models ?? [])
        .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
        .map((m) => ({
          id: (m.name ?? '').replace(/^models\//, ''),
          label: m.displayName || (m.name ?? '').replace(/^models\//, ''),
        }))
        .filter((m) => Boolean(m.id))
        .slice(0, 20);
      return { ok: true, models, source: 'Google AI API' };
    }

    // 2. Claude live /v1/models
    if (req.provider === 'claude' && apiKey) {
      const res = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
      });
      if (!res.ok) return { ok: false, error: `Claude models error (${res.status})` };
      const data = (await res.json()) as {
        data?: { id: string; display_name?: string }[];
      };
      const models: AiModelOption[] = (data.data ?? []).slice(0, 20).map((m) => ({
        id: m.id,
        label: m.display_name || m.id,
      }));
      return { ok: true, models, source: 'Anthropic API' };
    }

    // 3. OpenRouter public /api/v1/models (works even with 0 key)
    if (req.provider === 'openrouter') {
      const res = await fetch('https://openrouter.ai/api/v1/models');
      if (!res.ok) return { ok: false, error: `OpenRouter error (${res.status})` };
      const data = (await res.json()) as { data?: { id: string; name?: string }[] };
      const models: AiModelOption[] = [
        { id: 'openrouter/free', label: 'Auto Free Router', badge: 'Free' },
        ...(data.data ?? []).slice(0, 25).map((m) => ({
          id: m.id,
          label: m.name || m.id,
          badge: m.id.endsWith(':free') ? ('Free' as const) : undefined,
        })),
      ];
      return { ok: true, models, source: 'OpenRouter Live Catalog' };
    }

    // 4. OpenAI-compatible /models (OpenAI, DeepSeek, Grok, Qwen, Custom)
    if (apiKey) {
      const base = (req.provider === 'custom' && req.customEndpoint?.trim()
        ? req.customEndpoint.trim()
        : preset.endpoint
      ).replace(/\/chat\/completions\/?$/, '');
      const res = await fetch(`${base}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) return { ok: false, error: `${preset.shortName} models error (${res.status})` };
      const data = (await res.json()) as { data?: { id: string }[] };
      const models: AiModelOption[] = (data.data ?? []).slice(0, 20).map((m) => ({
        id: m.id,
        label: m.id,
      }));
      return { ok: true, models, source: `${preset.shortName} API` };
    }

    return {
      ok: false,
      error: 'Web mode uses the latest built-in list; add an API Key to sync directly from the provider.',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not sync model list.',
    };
  }
}

// Clean up remembered tab when user closes it
chrome.tabs.onRemoved.addListener((closedTabId) => {
  for (const [k, id] of projectWebTabMap.entries()) {
    if (id === closedTabId) {
      projectWebTabMap.delete(k);
    }
  }
});

// Clicking the LensP toolbar icon toggles the floating on-page UI
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  if (!tab.url.startsWith('http://') && !tab.url.startsWith('https://')) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_UI_VISIBLE' });
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
      await chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_UI_VISIBLE' });
    } catch (err) {
      console.error('[LensP] Failed to toggle floating UI:', err);
    }
  }
});

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunks: string[] = [];
  const CHUNK_SIZE = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE)));
  }
  return btoa(chunks.join(''));
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function handleGitHubRequest(req: GitHubRequest): Promise<GitHubResponse> {
  if (req.type === 'TRIGGER_DEPLOY_HOOK') {
    const rawUrl = req.hookUrl.trim();
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return { ok: false, error: 'Invalid Deploy Hook URL' };
    }
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Deploy Hook URL must use https://' };
    }
    try {
      const hookRes = await fetch(parsed.toString(), { method: 'POST' });
      if (!hookRes.ok) {
        return { ok: false, error: `Deploy Hook failed (HTTP ${hookRes.status})` };
      }
      return { ok: true, deployActive: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Deploy Hook network error' };
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${req.token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    if (req.type === 'GITHUB_LIST_REPOS') {
      const res = await fetch(
        'https://api.github.com/user/repos?sort=updated&per_page=30&affiliation=owner,collaborator',
        { headers },
      );
      if (!res.ok) {
        return { ok: false, error: `GitHub auth failed (HTTP ${res.status})` };
      }
      const data = (await res.json()) as {
        full_name: string;
        name: string;
        owner: { login: string };
        default_branch: string;
        private: boolean;
        permissions?: { push?: boolean; admin?: boolean };
      }[];
      return {
        ok: true,
        repos: data.map((r) => ({
          fullName: r.full_name,
          owner: r.owner.login,
          repo: r.name,
          defaultBranch: r.default_branch || 'main',
          private: Boolean(r.private),
          canPush: r.permissions ? Boolean(r.permissions.push || r.permissions.admin) : true,
        })),
      };
    }

    if (req.type === 'GITHUB_LIST_FILES') {
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/git/trees/${encodeURIComponent(req.branch)}?recursive=1`,
        { headers },
      );
      if (!res.ok) {
        return { ok: false, error: `Cannot read repo tree (HTTP ${res.status})` };
      }
      const data = (await res.json()) as { tree?: { path: string; type: string }[] };
      const files = (data.tree ?? [])
        .filter(
          (item) =>
            item.type === 'blob' &&
            /\.(tsx|jsx|html|css)$/i.test(item.path) &&
            !item.path.includes('node_modules/') &&
            !item.path.startsWith('dist/') &&
            (!item.path.startsWith('public/') || /^public\/[^/]+\.html?$/i.test(item.path)),
        )
        .map((item) => item.path)
        .slice(0, 40);
      return { ok: true, files };
    }

    const resolveFreshBlobSha = async (
      owner: string,
      repo: string,
      branch: string,
      filePath: string,
    ): Promise<string | undefined> => {
      const bust = Date.now();
      // Query exact latest commit SHA via /git/refs/heads/{branch} with cache-busting to bypass GitHub CDN cache
      const refRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs/heads/${encodeURIComponent(branch)}?_t=${bust}`,
        { headers, cache: 'no-store' },
      );
      const refTarget = refRes.ok
        ? ((await refRes.json()) as { object?: { sha?: string } }).object?.sha || branch
        : branch;
      const treeRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(refTarget)}?recursive=1&_t=${bust}`,
        { headers, cache: 'no-store' },
      );
      if (!treeRes.ok) return undefined;
      const treeData = (await treeRes.json()) as {
        tree?: { path: string; sha: string; type: string }[];
      };
      return (treeData.tree ?? []).find(
        (item) => item.type === 'blob' && item.path === filePath,
      )?.sha;
    };

    if (req.type === 'GITHUB_READ_FILE') {
      const encodedPath = req.filePath.split('/').map(encodeURIComponent).join('/');
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(req.branch)}&_t=${Date.now()}`,
        { headers, cache: 'no-store' },
      );

      let blobSha: string | undefined;
      if (res.ok) {
        const data = (await res.json()) as { content?: string; sha?: string };
        if (data.content) {
          return { ok: true, content: base64ToUtf8(data.content), sha: data.sha };
        }
        blobSha = data.sha;
      } else if (res.status !== 403) {
        return { ok: false, error: `Cannot read ${req.filePath} (HTTP ${res.status})` };
      }

      // GitHub Contents API rejects or omits content for files > 1 MB (HTTP 403 too_large).
      // Fall back to fresh commit Tree + Git Blobs API (supports files up to 100 MB).
      if (!blobSha) {
        blobSha = await resolveFreshBlobSha(req.owner, req.repo, req.branch, req.filePath);
      }

      if (!blobSha) {
        return { ok: false, error: `File not found in repo tree: ${req.filePath}` };
      }

      const blobRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/git/blobs/${encodeURIComponent(blobSha)}`,
        { headers, cache: 'no-store' },
      );
      if (!blobRes.ok) {
        return { ok: false, error: `Cannot read large file ${req.filePath} (HTTP ${blobRes.status})` };
      }
      const blobData = (await blobRes.json()) as { content?: string; encoding?: string };
      if (!blobData.content) {
        return { ok: false, error: 'Empty file content' };
      }
      const decoded =
        blobData.encoding === 'base64' ? base64ToUtf8(blobData.content) : blobData.content;
      return { ok: true, content: decoded, sha: blobSha };
    }

    if (req.type === 'GITHUB_WRITE_FILE') {
      const encodedPath = req.filePath.split('/').map(encodeURIComponent).join('/');
      const fetchLatestSha = async (): Promise<string | undefined> => {
        const readRes = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(req.branch)}&_t=${Date.now()}`,
          { headers, cache: 'no-store' },
        );
        if (readRes.ok) {
          const readData = (await readRes.json()) as { sha?: string };
          if (readData.sha) return readData.sha;
        }
        return resolveFreshBlobSha(req.owner, req.repo, req.branch, req.filePath);
      };

      // Always resolve fresh SHA before PUT so back-to-back Publish Live clicks never hit stale 409
      let sha = (await fetchLatestSha()) || req.sha;
      const base64Content = utf8ToBase64(req.content);
      const putUrl = `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/contents/${encodedPath}`;
      const doPut = (targetSha?: string) =>
        fetch(putUrl, {
          method: 'PUT',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: req.message,
            content: base64Content,
            branch: req.branch,
            ...(targetSha ? { sha: targetSha } : {}),
          }),
        });

      let res = await doPut(sha);
      // Auto-retry up to 2 times if GitHub still returns HTTP 409 during rapid concurrent saves
      for (let attempt = 0; attempt < 2 && res.status === 409; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const freshSha = await fetchLatestSha();
        if (freshSha) {
          sha = freshSha;
          res = await doPut(freshSha);
        }
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return {
          ok: false,
          error: `GitHub commit failed (HTTP ${res.status})${errBody ? `: ${errBody.slice(0, 120)}` : ''}`,
        };
      }
      const data = (await res.json()) as {
        content?: { sha?: string };
        commit?: { html_url?: string };
      };
      return {
        ok: true,
        sha: data.content?.sha,
        commitUrl: data.commit?.html_url,
      };
    }

    if (req.type === 'GITHUB_CREATE_BRANCH') {
      const refRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/git/ref/heads/${encodeURIComponent(req.baseBranch)}`,
        { headers },
      );
      if (!refRes.ok) {
        return {
          ok: false,
          error: `Cannot read base branch "${req.baseBranch}" (HTTP ${refRes.status})`,
        };
      }
      const refData = (await refRes.json()) as { object?: { sha?: string } };
      const baseSha = refData.object?.sha;
      if (!baseSha) return { ok: false, error: 'Base branch SHA not found' };

      const createRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/git/refs`,
        {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ref: `refs/heads/${req.newBranch}`,
            sha: baseSha,
          }),
        },
      );
      if (!createRes.ok) {
        const errBody = await createRes.text().catch(() => '');
        return {
          ok: false,
          error: `Cannot create branch "${req.newBranch}" (HTTP ${createRes.status})${errBody ? `: ${errBody.slice(0, 100)}` : ''}`,
        };
      }
      return { ok: true, branchName: req.newBranch };
    }

    if (req.type === 'GITHUB_CREATE_PR') {
      const prRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/pulls`,
        {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: req.title,
            head: req.headBranch,
            base: req.baseBranch,
            body: req.body,
          }),
        },
      );
      if (!prRes.ok) {
        const errBody = await prRes.text().catch(() => '');
        return {
          ok: false,
          error: `Cannot open Pull Request (HTTP ${prRes.status})${errBody ? `: ${errBody.slice(0, 100)}` : ''}`,
        };
      }
      const prData = (await prRes.json()) as { html_url?: string; number?: number };
      return { ok: true, prUrl: prData.html_url, prNumber: prData.number };
    }

    if (req.type === 'GITHUB_CHECK_DEPLOY') {
      const bust = Date.now();
      const refRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/git/refs/heads/${encodeURIComponent(req.branch)}?_t=${bust}`,
        { headers, cache: 'no-store' },
      );
      if (!refRes.ok) return { ok: true, deployActive: false };
      const commitSha = ((await refRes.json()) as { object?: { sha?: string } }).object?.sha;
      if (!commitSha) return { ok: true, deployActive: false };

      const [depRes, checkRes] = await Promise.all([
        fetch(
          `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/deployments?sha=${encodeURIComponent(commitSha)}&per_page=3&_t=${bust}`,
          { headers, cache: 'no-store' },
        ),
        fetch(
          `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}/commits/${encodeURIComponent(commitSha)}/check-runs?per_page=5&_t=${bust}`,
          { headers, cache: 'no-store' },
        ),
      ]);

      if (depRes.ok) {
        const deps = (await depRes.json()) as { environment?: string; creator?: { login?: string } }[];
        if (Array.isArray(deps) && deps.length > 0) {
          return {
            ok: true,
            deployActive: true,
            deployProvider: deps[0].creator?.login || deps[0].environment || 'Auto-Deploy',
          };
        }
      }
      if (checkRes.ok) {
        const checks = (await checkRes.json()) as { check_runs?: { name?: string; app?: { name?: string } }[] };
        const runs = checks.check_runs ?? [];
        if (runs.length > 0) {
          return {
            ok: true,
            deployActive: true,
            deployProvider: runs[0].app?.name || runs[0].name || 'CI/CD',
          };
        }
      }
      return { ok: true, deployActive: false };
    }

    if (req.type === 'GITHUB_VERIFY_REPO_MATCH') {
      const cleanHost = req.siteHost.toLowerCase().replace(/^www\./, '');
      const cleanTitle = req.pageTitle.replace(/^\(\d+\)\s*/, '').trim().toLowerCase();
      const snippets = req.pageSnippets
        .map((s) => s.replace(/\s+/g, ' ').trim().toLowerCase())
        .filter((s) => s.length >= 6);

      // 1. Check repo metadata (permissions.push + homepage URL)
      const repoRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(req.owner)}/${encodeURIComponent(req.repo)}?_t=${Date.now()}`,
        { headers, cache: 'no-store' },
      );
      if (!repoRes.ok) {
        return { ok: false, matched: false, error: `Cannot verify ${req.owner}/${req.repo} (HTTP ${repoRes.status})` };
      }
      const repoMeta = (await repoRes.json()) as {
        homepage?: string | null;
        permissions?: { push?: boolean; admin?: boolean };
      };
      if (repoMeta.permissions && !repoMeta.permissions.push && !repoMeta.permissions.admin) {
        return {
          ok: true,
          matched: false,
          matchReason: `No write permission on ${req.owner}/${req.repo}.`,
        };
      }
      if (repoMeta.homepage) {
        try {
          const homeHost = new URL(
            /^https?:\/\//i.test(repoMeta.homepage)
              ? repoMeta.homepage
              : `https://${repoMeta.homepage}`,
          ).hostname
            .toLowerCase()
            .replace(/^www\./, '');
          if (homeHost === cleanHost) {
            return { ok: true, matched: true, matchReason: 'Matched repository homepage URL' };
          }
        } catch {
          // Ignore malformed homepage URL
        }
      }

      // 2. Inspect primary source files (index.html, public/index.html, src/App.tsx, app/layout.tsx)
      const probeFiles = ['index.html', 'public/index.html', 'src/App.tsx', 'src/App.jsx', 'app/layout.tsx'];
      let matchedSnippets = 0;
      let matchedTitle = false;

      for (const filePath of probeFiles) {
        const readRes = await handleGitHubRequest({
          type: 'GITHUB_READ_FILE',
          token: req.token,
          owner: req.owner,
          repo: req.repo,
          branch: req.branch,
          filePath,
        });
        if (!readRes.ok || !readRes.content) continue;
        const lowerContent = readRes.content.toLowerCase();

        if (cleanHost.length >= 4 && lowerContent.includes(cleanHost)) {
          return { ok: true, matched: true, matchReason: `Matched domain in ${filePath}` };
        }
        if (cleanTitle.length >= 4 && lowerContent.includes(cleanTitle)) {
          matchedTitle = true;
        }
        for (const snip of snippets) {
          if (lowerContent.includes(snip)) {
            matchedSnippets += 1;
          }
        }
        if (matchedTitle || matchedSnippets >= 2) {
          return {
            ok: true,
            matched: true,
            matchReason: matchedTitle
              ? `Matched page title in ${filePath}`
              : `Matched ${matchedSnippets} content blocks in ${filePath}`,
          };
        }
      }

      return {
        ok: true,
        matched: false,
        matchReason: `${req.owner}/${req.repo} does not match ${req.siteHost}.`,
      };
    }

    return { ok: false, error: 'Unsupported GitHub request' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error calling GitHub API',
    };
  }
}

async function handleLiveCloudRequest(req: LiveCloudRequest): Promise<LiveCloudResponse> {
  const base = (req.workerUrl || DEFAULT_LIVE_CLOUD_URL).replace(/\/+$/, '');
  try {
    if (req.type === 'LIVE_CLOUD_REGISTER') {
      const res = await fetch(`${base}/api/sites/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: req.domain }),
      });
      const data = (await res.json()) as LiveCloudResponse;
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || `Register failed (HTTP ${res.status})` };
      }
      return data;
    }

    if (req.type === 'LIVE_CLOUD_PUBLISH') {
      const res = await fetch(`${base}/api/sites/${encodeURIComponent(req.siteId)}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${req.writeKey}`,
        },
        body: JSON.stringify({
          css: req.css,
          texts: req.texts,
          htmls: req.htmls,
          merge: req.merge ?? true,
        }),
      });
      const data = (await res.json()) as LiveCloudResponse;
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || `Publish failed (HTTP ${res.status})` };
      }
      return data;
    }

    if (req.type === 'LIVE_CLOUD_REVERT') {
      const res = await fetch(`${base}/api/sites/${encodeURIComponent(req.siteId)}/revert`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${req.writeKey}` },
      });
      const data = (await res.json()) as LiveCloudResponse;
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || `Revert failed (HTTP ${res.status})` };
      }
      return data;
    }

    if (req.type === 'LIVE_CLOUD_CLEAR') {
      const res = await fetch(`${base}/api/sites/${encodeURIComponent(req.siteId)}/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${req.writeKey}` },
      });
      const data = (await res.json()) as LiveCloudResponse;
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || `Clear failed (HTTP ${res.status})` };
      }
      return data;
    }

    return { ok: false, error: 'Unsupported Live Cloud request' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Live Cloud network error',
    };
  }
}

chrome.runtime.onMessage.addListener(
  (
    message:
      | AiCallRequest
      | OpenOrFocusWebAiRequest
      | FocusWebAiTabRequest
      | ReadLatestWebAiReplyRequest
      | FetchProviderModelsRequest
      | LocalBridgeRequest
      | GitHubRequest
      | LiveCloudRequest,
    sender,
    sendResponse,
  ) => {
    if (message?.type === 'CALL_AI_PROVIDER') {
      void callAiProvider(message).then(sendResponse);
      return true;
    }
    if (message?.type === 'OPEN_OR_FOCUS_WEB_AI') {
      void openOrFocusWebAiTab(message, sender.tab?.windowId).then(sendResponse);
      return true;
    }
    if (message?.type === 'FOCUS_WEB_AI_TAB') {
      void focusWebAiTab(message).then(sendResponse);
      return true;
    }
    if (message?.type === 'READ_LATEST_WEB_AI_REPLY') {
      void readLatestWebAiReply(message).then(sendResponse);
      return true;
    }
    if (message?.type === 'FETCH_PROVIDER_MODELS') {
      void fetchProviderModels(message).then(sendResponse);
      return true;
    }
    if (message?.type?.startsWith('BRIDGE_')) {
      void handleBridgeRequest(message as LocalBridgeRequest).then(sendResponse);
      return true;
    }
    if (message?.type?.startsWith('GITHUB_') || message?.type === 'TRIGGER_DEPLOY_HOOK') {
      void handleGitHubRequest(message as GitHubRequest).then(sendResponse);
      return true;
    }
    if (message?.type?.startsWith('LIVE_CLOUD_')) {
      void handleLiveCloudRequest(message as LiveCloudRequest).then(sendResponse);
      return true;
    }
    return false;
  },
);
