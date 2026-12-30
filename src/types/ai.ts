export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'deepseek'
  | 'grok'
  | 'qwen'
  | 'openrouter'
  | 'custom';

export type WebAiTargetId = 'chatgpt' | 'claude' | 'gemini' | 'deepseek' | 'grok' | 'qwen';

export interface WebAiTarget {
  id: WebAiTargetId;
  name: string;
  baseUrl: string;
  supportsQueryPrefill: boolean;
  buildUrl: (prompt: string) => string;
}

export interface AiModelOption {
  id: string;
  label: string;
  badge?: 'Free' | 'Fast' | 'Pro' | 'New' | 'Ultra';
  locked?: boolean;
  lockReason?: string;
}

export interface AiProviderPreset {
  id: AiProviderId;
  name: string;
  shortName: string;
  defaultModel: string;
  models: AiModelOption[];
  /** Primary model list shown when connected via Web account (matches the provider's web UI) */
  webModels?: AiModelOption[];
  /** Secondary / legacy models grouped under "More models >" so the main list stays clean */
  moreWebModels?: AiModelOption[];
  endpoint: string;
  keyPlaceholder: string;
  keyUrl: string;
  freeTier?: boolean;
}

export type ThinkingEffort = 'low' | 'medium' | 'high' | 'extra' | 'max';

export interface ProviderUsageStats {
  requestsInSession: number;
  /** Epoch ms timestamps of requests sent within the last 7 days */
  requestTimestamps?: number[];
  remainingPct?: number;
  updatedAt: string;
}

export interface ProviderQuotaWindows {
  fiveHourPct: number;
  fiveHourUsed: number;
  fiveHourResetLabel: string;
  weeklyPct: number;
  weeklyUsed: number;
  weeklyResetLabel: string;
  isHeaderBacked: boolean;
}

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SOFT_5H_BUDGET = 50;
const SOFT_WEEKLY_BUDGET = 300;

function formatResetRemaining(msRemaining: number): string {
  if (msRemaining <= 0) return 'Sẵn sàng';
  const totalMins = Math.max(1, Math.ceil(msRemaining / 60_000));
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function computeQuotaWindows(stats?: ProviderUsageStats): ProviderQuotaWindows {
  const now = Date.now();
  const timestamps = stats?.requestTimestamps ?? [];
  const in5h = timestamps.filter((ts) => now - ts <= FIVE_HOURS_MS);
  const in7d = timestamps.filter((ts) => now - ts <= SEVEN_DAYS_MS);
  const fiveHourUsed = in5h.length;
  const weeklyUsed = in7d.length;

  const isHeaderBacked = typeof stats?.remainingPct === 'number';
  const fiveHourPct = isHeaderBacked
    ? Math.max(0, Math.min(100, Math.round(stats!.remainingPct!)))
    : Math.max(0, Math.round(100 - (Math.min(fiveHourUsed, SOFT_5H_BUDGET) / SOFT_5H_BUDGET) * 100));

  const weeklyPct = Math.max(
    0,
    Math.round(100 - (Math.min(weeklyUsed, SOFT_WEEKLY_BUDGET) / SOFT_WEEKLY_BUDGET) * 100),
  );

  const oldest5h = in5h.length > 0 ? Math.min(...in5h) : null;
  const oldest7d = in7d.length > 0 ? Math.min(...in7d) : null;

  return {
    fiveHourPct,
    fiveHourUsed,
    fiveHourResetLabel: oldest5h ? formatResetRemaining(oldest5h + FIVE_HOURS_MS - now) : 'Sẵn sàng',
    weeklyPct,
    weeklyUsed,
    weeklyResetLabel: oldest7d ? formatResetRemaining(oldest7d + SEVEN_DAYS_MS - now) : 'Sẵn sàng',
    isHeaderBacked,
  };
}

export interface AiConnectionConfig {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  thinkingEffort: ThinkingEffort;
  customEndpoint?: string;
}

/** Multi-provider vault stored locally: supports both 0-key Web Accounts and 1-time-setup API Keys */
export interface AiVaultState {
  activeMode: 'web' | 'api';
  activeWebTarget: WebAiTargetId;
  /** Web AI brands the user has connected/signed into via the '+' button */
  connectedWebTargets?: WebAiTargetId[];
  activeProvider: AiProviderId;
  activeModel: string;
  thinkingEffort: ThinkingEffort;
  keys: Partial<Record<AiProviderId, string>>;
  usageByProvider?: Partial<Record<AiProviderId, ProviderUsageStats>>;
  /** Live-synced model lists fetched from provider /models API endpoints */
  syncedModelsByProvider?: Partial<Record<AiProviderId, AiModelOption[]>>;
  customEndpoint?: string;
}

export interface FetchProviderModelsRequest {
  type: 'FETCH_PROVIDER_MODELS';
  provider: AiProviderId;
  apiKey?: string;
  customEndpoint?: string;
}

export type FetchProviderModelsResponse =
  | { ok: true; models: AiModelOption[]; source: string }
  | { ok: false; error: string };

export interface AiCallRequest {
  type: 'CALL_AI_PROVIDER';
  config: AiConnectionConfig;
  systemPrompt: string;
  userPrompt: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
}

export interface OpenOrFocusWebAiRequest {
  type: 'OPEN_OR_FOCUS_WEB_AI';
  siteKey: string;
  targetId: WebAiTargetId;
  launchUrl: string;
  linkedWebChatUrl?: string;
  promptText?: string;
  autoSubmit?: boolean;
  /** When true, runs in a background tab and returns the assistant reply text without stealing focus */
  background?: boolean;
}

export interface FocusWebAiTabRequest {
  type: 'FOCUS_WEB_AI_TAB';
  siteKey: string;
  targetId: WebAiTargetId;
  fallbackUrl: string;
}

export interface ReadLatestWebAiReplyRequest {
  type: 'READ_LATEST_WEB_AI_REPLY';
  siteKey: string;
  targetId: WebAiTargetId;
}

export interface PollWebAiStatusResponse {
  ok: boolean;
  streaming?: boolean;
  responseCount?: number;
  replyText?: string;
  replyImages?: string[];
  replyCodeBlocks?: { lang: string; code: string }[];
  tabUrl?: string;
  error?: string;
}

export type OpenOrFocusWebAiResponse =
  | {
      ok: true;
      reusedTab: boolean;
      autoSent?: boolean;
      initialResponseCount?: number;
      prevLastText?: string;
      replyText?: string;
      replyImages?: string[];
      replyCodeBlocks?: { lang: string; code: string }[];
      tabUrl?: string;
    }
  | { ok: false; error: string };

export interface LocalBridgeHealth {
  online: boolean;
  projectName?: string;
  workspace?: string;
  files?: string[];
}

export type LocalBridgeRequest =
  | { type: 'BRIDGE_HEALTH' }
  | { type: 'BRIDGE_READ_FILE'; filePath: string }
  | { type: 'BRIDGE_WRITE_FILE'; filePath: string; content: string }
  | { type: 'BRIDGE_SAVE_IMAGE'; dataUrl: string; filename?: string }
  | { type: 'BRIDGE_UNDO' }
  | {
      type: 'BRIDGE_APPLY_PROMPT';
      prompt: string;
      aiConfig: AiConnectionConfig;
      targetFile?: string;
    };

export interface LocalBridgeResponse {
  ok: boolean;
  error?: string;
  projectName?: string;
  workspace?: string;
  files?: string[];
  filePath?: string;
  content?: string;
  publicUrl?: string;
  summary?: string;
  modifiedFiles?: string[];
}

export type AiCallResponse =
  | { ok: true; text: string; model: string; remainingPct?: number }
  | { ok: false; error: string };

export const MAX_URL_PREFILL_LENGTH = 1800;

export const WEB_AI_TARGETS: WebAiTarget[] = [
  {
    id: 'gemini',
    name: 'Gemini (Web)',
    baseUrl: 'https://gemini.google.com/app',
    supportsQueryPrefill: false,
    buildUrl: () => 'https://gemini.google.com/app',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT (Web)',
    baseUrl: 'https://chatgpt.com/',
    supportsQueryPrefill: true,
    buildUrl: (prompt) =>
      prompt.length <= MAX_URL_PREFILL_LENGTH
        ? `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`
        : 'https://chatgpt.com/',
  },
  {
    id: 'claude',
    name: 'Claude (Web)',
    baseUrl: 'https://claude.ai/new',
    supportsQueryPrefill: true,
    buildUrl: (prompt) =>
      prompt.length <= MAX_URL_PREFILL_LENGTH
        ? `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
        : 'https://claude.ai/new',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek (Web)',
    baseUrl: 'https://chat.deepseek.com/',
    supportsQueryPrefill: false,
    buildUrl: () => 'https://chat.deepseek.com/',
  },
  {
    id: 'grok',
    name: 'Grok (Web)',
    baseUrl: 'https://grok.com/',
    supportsQueryPrefill: true,
    buildUrl: (prompt) =>
      prompt.length <= MAX_URL_PREFILL_LENGTH
        ? `https://grok.com/?q=${encodeURIComponent(prompt)}`
        : 'https://grok.com/',
  },
  {
    id: 'qwen',
    name: 'Qwen (Web)',
    baseUrl: 'https://chat.qwen.ai/',
    supportsQueryPrefill: false,
    buildUrl: () => 'https://chat.qwen.ai/',
  },
];

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'gemini',
    name: 'Gemini (Google)',
    shortName: 'Gemini',
    defaultModel: 'gemini-2.5-flash',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', badge: 'Free' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', badge: 'Pro' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', badge: 'Fast' },
    ],
    webModels: [
      { id: 'auto', label: 'Tự động' },
      { id: 'helium', label: 'Helium', badge: 'New' },
      { id: 'neon', label: 'Neon', badge: 'Pro' },
      { id: 'carbon', label: 'Carbon', badge: 'Ultra', locked: true, lockReason: 'Cần nâng cấp gói Ultra' },
    ],
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
    keyPlaceholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/apikey',
    freeTier: true,
  },
  {
    id: 'openai',
    name: 'ChatGPT (OpenAI)',
    shortName: 'ChatGPT',
    defaultModel: 'gpt-6.1-terra',
    models: [
      { id: 'gpt-6.1-luna', label: 'GPT-6.1 Luna', badge: 'Fast' },
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', badge: 'New' },
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', badge: 'Pro' },
      { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', badge: 'Ultra' },
    ],
    webModels: [
      { id: 'auto', label: 'Tự động' },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna', badge: 'Fast' },
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', badge: 'New' },
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', badge: 'Pro', locked: true, lockReason: 'Cần gói Plus / Team' },
      { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', badge: 'Ultra', locked: true, lockReason: 'Cần gói ChatGPT Pro' },
    ],
    moreWebModels: [
      { id: 'gpt-6.1-sol', label: 'GPT-6.1 Sol', badge: 'Pro', locked: true, lockReason: 'Cần gói Plus / Team' },
      { id: 'gpt-4o', label: 'GPT-4o (Legacy)' },
    ],
    endpoint: 'https://api.openai.com/v1/chat/completions',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    shortName: 'Claude',
    defaultModel: 'claude-sonnet-5-6',
    models: [
      { id: 'claude-haiku-5-5', label: 'Haiku 5.5', badge: 'Fast' },
      { id: 'claude-sonnet-5-6', label: 'Sonnet 5.6', badge: 'New' },
      { id: 'claude-opus-5-6', label: 'Opus 5.6', badge: 'Pro' },
      { id: 'claude-fable-5-2', label: 'Fable 5.2', badge: 'Ultra' },
    ],
    webModels: [
      { id: 'fable-5.2', label: 'Fable 5.2', badge: 'Ultra', locked: true, lockReason: 'Pro, Max, hoặc Ultra' },
      { id: 'opus-5.6', label: 'Opus 5.6', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'sonnet-5.6', label: 'Sonnet 5.6' },
      { id: 'haiku-5.5', label: 'Haiku 5.5', badge: 'Fast' },
    ],
    moreWebModels: [
      { id: 'fable-5.1', label: 'Fable 5.1', badge: 'Ultra', locked: true, lockReason: 'Pro, Max, hoặc Ultra' },
      { id: 'fable-5', label: 'Fable 5', badge: 'Ultra', locked: true, lockReason: 'Pro, Max, hoặc Ultra' },
      { id: 'opus-5.5', label: 'Opus 5.5', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'opus-5', label: 'Opus 5', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'opus-4.8', label: 'Opus 4.8', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'opus-4.7', label: 'Opus 4.7', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'opus-4.6', label: 'Opus 4.6', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'opus-3', label: 'Opus 3', badge: 'Pro', locked: true, lockReason: 'Cần nâng cấp gói Pro' },
      { id: 'sonnet-5.5', label: 'Sonnet 5.5' },
      { id: 'sonnet-5', label: 'Sonnet 5' },
    ],
    endpoint: 'https://api.anthropic.com/v1/messages',
    keyPlaceholder: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    shortName: 'DeepSeek',
    defaultModel: 'deepseek-v4.1-flash',
    models: [
      { id: 'deepseek-v4.1-flash', label: 'DeepSeek-V4.1-Flash', badge: 'Fast' },
      { id: 'deepseek-v4-pro', label: 'DeepSeek-V4 Pro', badge: 'Pro' },
      { id: 'deepseek-chat', label: 'DeepSeek Chat (Alias)' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner (Alias)' },
    ],
    webModels: [
      { id: 'deepseek-v4.1-flash', label: 'DeepSeek-V4.1-Flash', badge: 'Fast' },
      { id: 'deepseek-v4-pro', label: 'DeepSeek-V4 Pro', badge: 'New' },
    ],
    moreWebModels: [
      { id: 'deepseek-v3', label: 'DeepSeek-V3' },
      { id: 'deepseek-r1', label: 'DeepSeek-R1' },
    ],
    endpoint: 'https://api.deepseek.com/chat/completions',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'grok',
    name: 'Grok (xAI)',
    shortName: 'Grok',
    defaultModel: 'grok-4.3',
    models: [
      { id: 'grok-4.3', label: 'Grok 4.3', badge: 'Fast' },
      { id: 'grok-4.7', label: 'Grok 4.7', badge: 'New' },
      { id: 'grok-4.20-multi-agent', label: 'Grok 4.20 Multi-Agent', badge: 'Pro' },
    ],
    webModels: [
      { id: 'grok-4.3', label: 'Grok 4.3', badge: 'Fast' },
      { id: 'grok-4.7', label: 'Grok 4.7', badge: 'New' },
      { id: 'grok-4.7-heavy', label: 'Grok 4.7 Heavy', badge: 'Ultra', locked: true, lockReason: 'Cần gói SuperGrok Heavy' },
    ],
    moreWebModels: [
      { id: 'grok-4.6', label: 'Grok 4.6' },
      { id: 'grok-4.5', label: 'Grok 4.5' },
      { id: 'grok-4.20-multi-agent', label: 'Grok 4.20 Multi-Agent', badge: 'Pro' },
    ],
    endpoint: 'https://api.x.ai/v1/chat/completions',
    keyPlaceholder: 'xai-...',
    keyUrl: 'https://console.x.ai/',
  },
  {
    id: 'qwen',
    name: 'Qwen (Alibaba)',
    shortName: 'Qwen',
    defaultModel: 'qwen3.8-flash',
    models: [
      { id: 'qwen3.8-flash', label: 'Qwen3.8-Flash', badge: 'Fast' },
      { id: 'qwen3.8-plus', label: 'Qwen3.8-Plus' },
      { id: 'qwen4-max', label: 'Qwen4-Max', badge: 'New' },
    ],
    webModels: [
      { id: 'qwen3.8-flash', label: 'Qwen3.8-Flash', badge: 'Fast' },
      { id: 'qwen3.8-plus', label: 'Qwen3.8-Plus' },
      { id: 'qwen4-max', label: 'Qwen4-Max', badge: 'New' },
    ],
    moreWebModels: [
      { id: 'qwen3.8-max', label: 'Qwen3.8-Max', badge: 'Pro' },
      { id: 'qwen3.7-max', label: 'Qwen3.7-Max' },
      { id: 'qwen3-omni', label: 'Qwen3-Omni' },
    ],
    endpoint: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://dashscope.console.aliyun.com/apiKey',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    defaultModel: 'openrouter/free',
    models: [
      { id: 'openrouter/free', label: 'Auto Free Router', badge: 'Free' },
      { id: 'deepseek/deepseek-r1:free', label: 'DeepSeek R1', badge: 'Free' },
      { id: 'qwen/qwen3-coder:free', label: 'Qwen3 Coder', badge: 'Free' },
      { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash', badge: 'Fast' },
      { id: 'anthropic/claude-sonnet-4', label: 'Claude Sonnet 4', badge: 'Pro' },
      { id: 'openai/gpt-4o', label: 'GPT-4o', badge: 'Pro' },
    ],
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    keyPlaceholder: 'sk-or-...',
    keyUrl: 'https://openrouter.ai/keys',
    freeTier: true,
  },
  {
    id: 'custom',
    name: 'Custom Endpoint',
    shortName: 'Custom',
    defaultModel: 'gpt-4o-mini',
    models: [{ id: 'gpt-4o-mini', label: 'Custom Model' }],
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://openrouter.ai/keys',
  },
];

export const DEFAULT_AI_VAULT: AiVaultState = {
  activeMode: 'web',
  activeWebTarget: 'chatgpt',
  connectedWebTargets: [],
  activeProvider: 'gemini',
  activeModel: 'gemini-2.5-flash',
  thinkingEffort: 'medium',
  keys: {},
  usageByProvider: {},
};

export function getProviderPreset(id: AiProviderId): AiProviderPreset {
  return AI_PROVIDER_PRESETS.find((p) => p.id === id) ?? AI_PROVIDER_PRESETS[0];
}

export function getWebAiTarget(id: WebAiTargetId): WebAiTarget {
  return WEB_AI_TARGETS.find((t) => t.id === id) ?? WEB_AI_TARGETS[1];
}

/** Resolves the active model option and automatically falls back if the stored model is locked */
export function resolveActiveModelOption(vault: AiVaultState): AiModelOption {
  const preset = getProviderPreset(vault.activeProvider);
  const primaryPool =
    vault.activeMode === 'web' && preset.webModels
      ? preset.webModels
      : (vault.syncedModelsByProvider?.[vault.activeProvider] ?? preset.models);
  const fullPool = [
    ...primaryPool,
    ...(vault.activeMode === 'web' && preset.moreWebModels ? preset.moreWebModels : []),
  ];
  const matched = fullPool.find((m) => m.id === vault.activeModel);
  if (matched && !matched.locked) return matched;
  return primaryPool.find((m) => !m.locked) ?? fullPool.find((m) => !m.locked) ?? preset.models[0];
}

export function getActiveConnection(vault: AiVaultState | null): AiConnectionConfig | null {
  if (!vault || vault.activeMode !== 'api') return null;
  const apiKey = vault.keys[vault.activeProvider]?.trim();
  if (!apiKey) return null;
  return {
    provider: vault.activeProvider,
    model: vault.activeModel || getProviderPreset(vault.activeProvider).defaultModel,
    apiKey,
    thinkingEffort: vault.thinkingEffort || 'medium',
    customEndpoint: vault.activeProvider === 'custom' ? vault.customEndpoint : undefined,
  };
}
