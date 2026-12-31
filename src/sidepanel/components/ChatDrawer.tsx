import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  ImagePlus,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import type { AiProviderId } from '../../types/ai';
import type { ProjectChatMessage } from '../../types/project';
import { AiBrandIcon } from './AiBrandIcon';
import { useI18n } from '../../utils/i18n';

interface ChatDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  provider: AiProviderId;
  providerName: string;
  modelLabel: string;
  projectName: string;
  isWebMode: boolean;
  isLocalCodeMode: boolean;
  messages: ProjectChatMessage[];
  loading: boolean;
  elapsedSec?: number;
  onStopWaiting?: () => void;
  error: string | null;
  onClearChat: () => Promise<void>;
  onOpenWebTab?: () => void;
  onSyncLatestWebReply?: () => Promise<void>;
  onClearError: () => void;
  onPreviewImageOnPage: (imgSrc: string) => void;
  onSaveImageToLocalCode?: (imgSrc: string) => Promise<void>;
  onApplyCodeBlockToLocal?: (code: string, lang: string) => Promise<void>;
  onPreviewCodeBlock?: (code: string, lang: string) => void;
  onUndoLocalCode?: () => Promise<void>;
}

/** Collapsible Code Block Card — collapsed by default so regular users focus on the live UI, not raw code */
function CollapsibleCodeCard({
  code,
  lang,
  appliedFile,
  isLocalCodeMode,
  onApplyCodeBlock,
  onPreviewCodeBlock,
}: {
  code: string;
  lang: string;
  appliedFile?: string;
  isLocalCodeMode: boolean;
  onApplyCodeBlock?: (code: string, lang: string) => Promise<void>;
  onPreviewCodeBlock?: (code: string, lang: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applying, setApplying] = useState(false);
  const { t } = useI18n();
  const lineCount = code.split('\n').length;

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#141418]">
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex min-w-0 items-center gap-1.5 text-left text-[#d4d4d8] hover:text-white"
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#71717a]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#71717a]" />
          )}
          {appliedFile ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#22c55e]" />
              <span className="truncate font-medium text-[#4ade80]">
                {t('chatUpdatedFile', { file: appliedFile })}
              </span>
            </span>
          ) : (
            <span className="truncate text-[#a1a1aa]">
              Code {(lang || 'tsx').toUpperCase()} · {t('chatLines', { count: lineCount })}
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isLocalCodeMode &&
            onPreviewCodeBlock &&
            /^(html|css)$/i.test(lang || '') && (
              <button
                type="button"
                onClick={() => onPreviewCodeBlock(code, lang)}
                className="inline-flex items-center gap-1 rounded-md bg-[#3b82f6]/18 px-2 py-0.5 text-[10px] font-medium text-[#93c5fd] transition hover:bg-[#3b82f6] hover:text-white"
              >
                <FileCode2 className="h-3 w-3" />
                <span>{t('chatPreviewOnPage')}</span>
              </button>
            )}
          {isLocalCodeMode && onApplyCodeBlock && !appliedFile && (
            <button
              type="button"
              disabled={applying}
              onClick={async () => {
                setApplying(true);
                try {
                  await onApplyCodeBlock(code, lang);
                } finally {
                  setApplying(false);
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-[#22c55e]/18 px-2 py-0.5 text-[10px] font-medium text-[#4ade80] transition hover:bg-[#22c55e] hover:text-black disabled:opacity-50"
            >
              {applying ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileCode2 className="h-3 w-3" />
              )}
              <span>{t('chatApply')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded px-1.5 py-0.5 text-[10px] text-[#71717a] hover:bg-white/[0.08] hover:text-white"
          >
            {expanded ? t('chatHideCode') : t('chatViewCode')}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-white/[0.06] bg-[#0e0e11]">
          <div className="flex items-center justify-end px-2.5 py-1">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1 text-[10px] text-[#a1a1aa] hover:text-white"
            >
              {copied ? (
                <Check className="h-3 w-3 text-[#22c55e]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>{copied ? t('chatCopied') : t('chatCopyCode')}</span>
            </button>
          </div>
          <pre className="max-h-56 overflow-auto px-2.5 pb-2.5 font-mono text-[11px] leading-relaxed text-[#d4d4d8]">
            {code}
          </pre>
        </div>
      )}
    </div>
  );
}

/** Lightweight, zero-dependency Markdown renderer with collapsed code blocks */
function SimpleMarkdown({
  text,
  isLocalCodeMode,
  onApplyCodeBlock,
  onPreviewCodeBlock,
}: {
  text: string;
  isLocalCodeMode: boolean;
  onApplyCodeBlock?: (code: string, lang: string) => Promise<void>;
  onPreviewCodeBlock?: (code: string, lang: string) => void;
}) {
  const segments = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[12.5px] leading-[1.6] text-[#e4e4e7]">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline > -1 ? inner.slice(0, firstNewline).trim() : 'tsx';
          const code = (firstNewline > -1 ? inner.slice(firstNewline + 1) : inner).trim();
          return (
            <CollapsibleCodeCard
              key={idx}
              code={code}
              lang={lang}
              isLocalCodeMode={isLocalCodeMode}
              onApplyCodeBlock={onApplyCodeBlock}
              onPreviewCodeBlock={onPreviewCodeBlock}
            />
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              if (trimmed.startsWith('### ')) {
                return (
                  <div key={lIdx} className="pt-1 text-[13px] font-semibold text-white">
                    {renderInline(trimmed.slice(4))}
                  </div>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <div key={lIdx} className="pt-1.5 text-[13.5px] font-semibold text-white">
                    {renderInline(trimmed.slice(3))}
                  </div>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <div key={lIdx} className="pt-1.5 text-[14px] font-bold text-white">
                    {renderInline(trimmed.slice(2))}
                  </div>
                );
              }
              if (/^[-*•]\s+/.test(trimmed)) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#71717a]" />
                    <span className="flex-1">{renderInline(trimmed.replace(/^[-*•]\s+/, ''))}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-white">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-white/[0.08] px-1 py-0.2 font-mono text-[11px] text-[#e4e4e7]"
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

export function ChatDrawer({
  open,
  onOpen,
  onClose,
  provider,
  providerName,
  modelLabel,
  projectName,
  isWebMode,
  isLocalCodeMode,
  messages,
  loading,
  elapsedSec = 0,
  onStopWaiting,
  error,
  onClearChat,
  onOpenWebTab,
  onSyncLatestWebReply,
  onClearError,
  onPreviewImageOnPage,
  onSaveImageToLocalCode,
  onApplyCodeBlockToLocal,
  onPreviewCodeBlock,
  onUndoLocalCode,
}: ChatDrawerProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingImgKey, setSavingImgKey] = useState<string | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages.length, loading, error]);

  if (!open) {
    return (
      <button
        type="button"
        data-lensp-ui="true"
        onClick={onOpen}
        aria-label="Open AI chat drawer"
        data-lensp-action="open-chat-drawer"
        title="Open AI chat drawer"
        className="pointer-events-auto fixed bottom-4 left-4 inline-flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#e4e4e7] transition hover:text-white lp-glass-card"
      >
        <PanelLeftOpen className="h-4 w-4 text-[#a1a1aa]" />
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60a5fa]" />
        ) : (
          <AiBrandIcon provider={provider} size={14} />
        )}
        {messages.length > 0 && (
          <span className="rounded-md bg-white/10 px-1.5 py-0.2 font-mono text-[10px] text-[#d4d4d8]">
            {messages.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <aside
      data-lensp-ui="true"
      role="complementary"
      aria-label="LensP AI Chat Drawer"
      className="pointer-events-auto fixed top-4 bottom-28 left-4 flex w-[min(344px,calc(100vw-376px))] min-w-[260px] flex-col overflow-hidden lp-glass-card"
      style={{ borderRadius: '18px' }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <AiBrandIcon provider={provider} size={15} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-white">
                {modelLabel || providerName}
              </span>
              {isLocalCodeMode && (
                <span className="shrink-0 rounded bg-[#22c55e]/15 px-1.5 py-0.2 text-[9px] font-semibold text-[#4ade80]">
                  Local Code
                </span>
              )}
            </div>
            <div className="truncate text-[10px] text-[#71717a]">{projectName}</div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isLocalCodeMode && onUndoLocalCode && (
            <button
              type="button"
              onClick={() => void onUndoLocalCode()}
              aria-label="Undo last code edit"
              data-lensp-action="undo-local-code"
              title="Undo last local code edit"
              className="rounded-lg p-1.5 text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          {isWebMode && onOpenWebTab && (
            <button
              type="button"
              onClick={onOpenWebTab}
              aria-label={t('chatOpenTab', { provider: providerName })}
              data-lensp-action="open-web-ai-tab"
              title={t('chatOpenTab', { provider: providerName })}
              className="rounded-lg p-1.5 text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void onClearChat()}
              aria-label="New conversation"
              data-lensp-action="clear-chat"
              title="Start a new conversation for this project"
              className="rounded-lg p-1.5 text-[#71717a] transition hover:bg-white/[0.08] hover:text-[#f87171]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Collapse AI chat drawer"
            data-lensp-action="close-chat-drawer"
            title="Collapse chat drawer"
            className="rounded-lg p-1.5 text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Conversation Body */}
      <div ref={scrollRef} className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 && !loading && !error && (
          <div className="py-10 text-center text-xs text-[#71717a]">
            {t('chatEmptyPrompt', { provider: providerName })}
          </div>
        )}

        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[88%] rounded-2xl bg-[#222226] px-3 py-2 text-[12.5px] leading-relaxed text-[#f4f4f5] whitespace-pre-wrap">
                  {msg.content}
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="space-y-2">
              <div className="flex items-center justify-between text-[10px] text-[#71717a]">
                <span className="inline-flex items-center gap-1.5">
                  <AiBrandIcon provider={provider} size={12} />
                  <span>{msg.model || providerName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(msg.content);
                    setCopiedId(msg.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                >
                  {copiedId === msg.id ? (
                    <Check className="h-3 w-3 text-[#22c55e]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedId === msg.id ? t('chatCopied') : 'Copy'}</span>
                </button>
              </div>

              {msg.content && (
                <SimpleMarkdown
                  text={msg.content}
                  isLocalCodeMode={isLocalCodeMode}
                  onApplyCodeBlock={onApplyCodeBlockToLocal}
                  onPreviewCodeBlock={onPreviewCodeBlock}
                />
              )}

              {/* Collapsed Code Blocks extracted from Web AI (auto-applied in Local Code mode!) */}
              {msg.codeBlocks && msg.codeBlocks.length > 0 && (
                <div className="space-y-1.5">
                  {msg.codeBlocks.map((cb, cIdx) => (
                    <CollapsibleCodeCard
                      key={`${msg.id}_cb_${cIdx}`}
                      code={cb.code}
                      lang={cb.lang}
                      appliedFile={cb.appliedFile}
                      isLocalCodeMode={isLocalCodeMode}
                      onApplyCodeBlock={onApplyCodeBlockToLocal}
                      onPreviewCodeBlock={onPreviewCodeBlock}
                    />
                  ))}
                </div>
              )}

              {/* Generated Images (rendered directly inside LensP Left Chat Drawer!) */}
              {msg.images && msg.images.length > 0 && (
                <div className="space-y-2">
                  {msg.images.map((src, iIdx) => {
                    const imgKey = `${msg.id}_${iIdx}`;
                    return (
                      <div
                        key={imgKey}
                        className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0e0e11]"
                      >
                        <img
                          src={src}
                          alt="AI generated visual"
                          className="block max-h-64 w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-1.5 border-t border-white/[0.08] px-2.5 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewImageOnPage(src)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#3b82f6]/18 px-2 py-1 text-[10px] font-medium text-[#93c5fd] transition hover:bg-[#3b82f6] hover:text-white"
                              title={t('chatPreviewOnPage')}
                            >
                              <ImagePlus className="h-3 w-3" />
                              <span>{t('chatPreviewOnPage')}</span>
                            </button>
                            {isLocalCodeMode && onSaveImageToLocalCode && (
                              <button
                                type="button"
                                disabled={savingImgKey === imgKey}
                                onClick={async () => {
                                  setSavingImgKey(imgKey);
                                  try {
                                    await onSaveImageToLocalCode(src);
                                  } finally {
                                    setSavingImgKey(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-[#22c55e]/18 px-2 py-1 text-[10px] font-medium text-[#4ade80] transition hover:bg-[#22c55e] hover:text-black disabled:opacity-50"
                                title={t('chatSaveToCode')}
                              >
                                {savingImgKey === imgKey ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <FileCode2 className="h-3 w-3" />
                                )}
                                <span>{t('chatSaveToCode')}</span>
                              </button>
                            )}
                          </div>
                          <a
                            href={src}
                            download={`lensp-ai-${Date.now()}.jpg`}
                            title={t('chatDownloadImage')}
                            className="rounded-md p-1 text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#18181b] px-3 py-2.5 text-xs text-[#a1a1aa]">
            <div className="flex min-w-0 items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#60a5fa]" />
              <span className="truncate">
                {isLocalCodeMode
                  ? t('chatWaitingUi', { provider: providerName })
                  : t('chatWaitingReply', { provider: providerName })}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {elapsedSec > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-[#71717a]">
                  {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
                </span>
              )}
              {onStopWaiting && (
                <button
                  type="button"
                  onClick={onStopWaiting}
                  title={t('chatStop')}
                  className="inline-flex items-center gap-1 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#d4d4d8] hover:bg-white/15 hover:text-white"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>{t('chatStop')}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="space-y-2 rounded-xl border border-[#f87171]/25 bg-[#f87171]/10 px-3 py-2.5 text-xs text-[#fca5a5]">
            <p>{error}</p>
            <div className="flex flex-wrap items-center gap-2">
              {isWebMode && onSyncLatestWebReply && (
                <button
                  type="button"
                  onClick={() => void onSyncLatestWebReply()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#3b82f6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2563eb]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t('chatSyncReply')}</span>
                </button>
              )}
              {isWebMode && onOpenWebTab && (
                <button
                  type="button"
                  onClick={onOpenWebTab}
                  className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>{t('chatOpenTab', { provider: providerName })}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClearError}
                className="text-[11px] text-[#a1a1aa] hover:text-white"
              >
                {t('chatClose')}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
