import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, ChevronDown, Copy, GripHorizontal, Minus, Sparkles, X } from 'lucide-react';
import lenspLogoUrl from '../assets/lensp-logo.png';
import {
  HostBrandIcon,
  isMatchingHostDashboard,
  type HostPlatformId,
} from '../sidepanel/components/HostBrandIcon';
import { useI18n } from '../utils/i18n';
import {
  SETUP_GUIDE_STORAGE_KEY,
  loadActiveSetupGuide,
  saveActiveSetupGuide,
  type ActiveSetupGuide,
} from '../utils/storage';
import {
  clampCopilotPosition,
  collectVisibleActionObstacles,
  computeBestCopilotPosition,
  type CopilotCorner,
} from './setup-copilot-position';

function findCustomHeadTextarea(doc: Document): HTMLTextAreaElement | null {
  const candidates = Array.from(doc.querySelectorAll<HTMLTextAreaElement>('textarea')).filter(
    (el) => {
      if (el.disabled || el.readOnly) return false;
      const rect = el.getBoundingClientRect();
      return rect.width >= 120 && rect.height >= 40;
    },
  );
  if (candidates.length === 0) return null;

  // Prioritize explicit Head / Header code textareas (WPCode, Webflow, Framer, Wix)
  const prioritized = candidates.find((el) => {
    const fingerprint = [
      el.id,
      el.name,
      el.placeholder,
      el.getAttribute('aria-label') || '',
      el.closest('label, section, div')?.textContent?.slice(0, 120) || '',
    ]
      .join(' ')
      .toLowerCase();
    return /\b(head|header|ihaf_insert_header|custom.?code)\b/.test(fingerprint);
  });
  return prioritized ?? null;
}

function setNativeTextareaValue(el: HTMLTextAreaElement, nextValue: string): void {
  const proto = window.HTMLTextAreaElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) {
    setter.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function extractShortProjectName(siteKey: string): string {
  const host = siteKey.replace(/^https?:\/\//i, '').replace(/[:/].*$/, '');
  const parts = host.split('.');
  if (parts.length >= 3 && (host.endsWith('.pages.dev') || host.endsWith('.workers.dev'))) {
    return parts[0];
  }
  return host;
}

const DEFAULT_EXPANDED_WIDTH = 332;
const DEFAULT_EXPANDED_HEIGHT = 292;
const DEFAULT_MINIMIZED_WIDTH = 228;
const DEFAULT_MINIMIZED_HEIGHT = 42;

export function SetupGuideOverlay() {
  const { t } = useI18n();
  const [guide, setGuide] = useState<ActiveSetupGuide | null>(null);
  const [copied, setCopied] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const [hasTargetBox, setHasTargetBox] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    return clampCopilotPosition(
      vw - DEFAULT_EXPANDED_WIDTH - 16,
      72,
      DEFAULT_EXPANDED_WIDTH,
      DEFAULT_EXPANDED_HEIGHT,
      vw,
      vh,
    );
  });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const cornerRef = useRef<CopilotCorner>('top-right');
  const userMovedRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const getCardSize = useCallback(
    (isMin: boolean) => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect && rect.width > 40 && rect.height > 24) {
        return { width: rect.width, height: rect.height };
      }
      return isMin
        ? { width: DEFAULT_MINIMIZED_WIDTH, height: DEFAULT_MINIMIZED_HEIGHT }
        : { width: DEFAULT_EXPANDED_WIDTH, height: DEFAULT_EXPANDED_HEIGHT };
    },
    [],
  );

  const repositionSafely = useCallback(
    (forceAutoDodge = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { width, height } = getCardSize(minimized);

      if (userMovedRef.current && !forceAutoDodge) {
        setPos((prev) => {
          const clamped = clampCopilotPosition(prev.x, prev.y, width, height, vw, vh);
          return clamped.x === prev.x && clamped.y === prev.y ? prev : clamped;
        });
        return;
      }

      const obstacles = collectVisibleActionObstacles(document);
      const best = computeBestCopilotPosition(width, height, vw, vh, obstacles, cornerRef.current);
      cornerRef.current = best.corner;
      setPos((prev) => (prev.x === best.x && prev.y === best.y ? prev : { x: best.x, y: best.y }));
    },
    [getCardSize, minimized],
  );

  useEffect(() => {
    let active = true;
    const check = async () => {
      const current = await loadActiveSetupGuide();
      if (!active) return;
      if (current && isMatchingHostDashboard(current.platform, window.location.href, current.siteKey)) {
        setGuide(current);
      } else {
        setGuide(null);
      }
    };
    void check();

    // Auto-dismiss or sync when another tab completes setup or updates the active guide
    const onStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName === 'local' && SETUP_GUIDE_STORAGE_KEY in changes) {
        void check();
      }
    };
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onStorageChange);
    }
    return () => {
      active = false;
      if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(onStorageChange);
      }
    };
  }, []);

  // Re-check periodically on SPA dashboards (Cloudflare/Webflow/Framer/Wix/WPCode):
  // 1) whether a Head Code textarea appeared
  // 2) whether a Save / Deploy / Publish button appeared underneath the card -> auto-dodge
  useEffect(() => {
    if (!guide) {
      setHasTargetBox(false);
      return;
    }
    const scan = () => {
      setHasTargetBox(Boolean(findCustomHeadTextarea(document)));
      if (!dragStateRef.current) {
        repositionSafely();
      }
    };

    const rafId = window.requestAnimationFrame(scan);
    const timer = window.setInterval(scan, 900);
    const onViewportChange = () => {
      if (!dragStateRef.current) {
        repositionSafely();
      }
    };
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('scroll', onViewportChange, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(timer);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange);
    };
  }, [guide, repositionSafely]);

  const handleHeaderPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleHeaderPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= 4) {
      drag.moved = true;
      userMovedRef.current = true;
    }
    if (!drag.moved) return;
    const { width, height } = getCardSize(minimized);
    const next = clampCopilotPosition(
      drag.originX + dx,
      drag.originY + dy,
      width,
      height,
      window.innerWidth,
      window.innerHeight,
    );
    setPos(next);
  };

  const handleHeaderPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setIsDragging(false);
  };

  if (!guide) return null;

  const platformId = guide.platform as HostPlatformId;
  const project = extractShortProjectName(guide.siteKey);
  const stepKeyMap: Partial<Record<HostPlatformId, Parameters<typeof t>[0]>> = {
    cloudflare: 'copilotStepsCloudflare',
    wordpress: 'copilotStepsWordpress',
    shopify: 'copilotStepsShopify',
    framer: 'copilotStepsFramer',
    webflow: 'copilotStepsWebflow',
    wix: 'copilotStepsWix',
    lovable: 'copilotStepsLovable',
    vercel: 'copilotStepsVercel',
  };
  const stepKey = stepKeyMap[platformId] ?? 'copilotStepsCloudflare';
  const steps = t(stepKey, { project })
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);

  const isPromptHost = platformId === 'lovable' && Boolean(guide.aiPrompt);
  const payloadToCopy = isPromptHost && guide.aiPrompt ? guide.aiPrompt : guide.scriptTag;

  const handleCopy = () => {
    void navigator.clipboard.writeText(payloadToCopy);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleAutoFill = () => {
    const box = findCustomHeadTextarea(document);
    if (!box) return;
    const currentVal = box.value || '';
    if (!currentVal.includes(guide.scriptTag)) {
      const nextVal = currentVal.trim() ? `${currentVal.trimEnd()}\n${guide.scriptTag}` : guide.scriptTag;
      setNativeTextareaValue(box, nextVal);
    }
    box.focus();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setAutoFilled(true);
    window.setTimeout(() => setAutoFilled(false), 2600);
  };

  const handleDismiss = () => {
    setGuide(null);
    void saveActiveSetupGuide(null);
  };

  const positionClass = isDragging
    ? 'transition-none'
    : 'transition-[left,top] duration-300 ease-out';

  if (minimized) {
    return (
      <div
        ref={cardRef}
        data-lensp-panel="setup-copilot"
        style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        onPointerCancel={handleHeaderPointerUp}
        title={t('copilotDragHint')}
        className={`pointer-events-auto fixed z-[2147483647] flex max-w-[300px] cursor-grab select-none items-center gap-2 rounded-full border border-white/15 bg-[#161619]/96 py-1.5 pr-1.5 pl-2.5 text-[#f4f4f5] shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-xl active:cursor-grabbing ${positionClass}`}
      >
        <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[#71717a]" />
        <img src={lenspLogoUrl} alt="LensP" className="h-4 w-4 shrink-0 rounded object-cover" />
        <span className="truncate text-[11.5px] font-medium text-white">
          {t('copilotTitle', { site: guide.siteKey })}
        </span>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label={t('copilotExpand')}
          title={t('copilotExpand')}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white transition hover:bg-white/20"
        >
          <ChevronDown className="h-3 w-3 rotate-180" />
          <span>{t('copilotExpand')}</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t('closeLabel')}
          title={t('closeLabel')}
          className="rounded-full p-1 text-[#71717a] transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      data-lensp-panel="setup-copilot"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      className={`pointer-events-auto fixed z-[2147483647] w-[332px] overflow-hidden rounded-2xl border border-white/15 bg-[#161619]/96 p-3.5 text-[#f4f4f5] shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl ${positionClass}`}
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        onPointerCancel={handleHeaderPointerUp}
        title={t('copilotDragHint')}
        className="-mx-3.5 -mt-3.5 flex cursor-grab select-none items-center justify-between gap-2 px-3.5 pt-3.5 pb-2.5 active:cursor-grabbing"
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-[#52525b]" />
          <img src={lenspLogoUrl} alt="LensP" className="h-5 w-5 shrink-0 rounded-md object-cover" />
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold text-white">
              {t('copilotTitle', { site: guide.siteKey })}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-[#a1a1aa]">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-white shadow-xs">
                <HostBrandIcon platform={platformId} size={11} />
              </span>
              <span className="truncate">{guide.platformLabel}</span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label={t('copilotMinimize')}
            title={t('copilotMinimize')}
            className="rounded-md p-1 text-[#71717a] transition hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t('closeLabel')}
            title={t('closeLabel')}
            className="rounded-md p-1 text-[#71717a] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Exact 3-Click Checklist right beside the dashboard */}
      <ol className="flex flex-col gap-2 border-y border-white/[0.08] py-2.5 text-[11px] leading-relaxed text-[#e4e4e7]">
        {steps.map((stepText, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0a84ff]/20 text-[10px] font-semibold text-[#60a5fa]">
              {idx + 1}
            </span>
            <span className="min-w-0 flex-1">{stepText}</span>
          </li>
        ))}
      </ol>

      {/* Actions — single clear Primary CTA hierarchy */}
      <div className="mt-2.5 flex flex-col gap-1.5">
        {hasTargetBox && !isPromptHost ? (
          <>
            <button
              type="button"
              onClick={handleAutoFill}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 py-2 text-[11.5px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
            >
              {autoFilled ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>{autoFilled ? t('copilotAutoFilled') : t('copilotAutoFill')}</span>
            </button>
            <div className="flex items-center justify-between px-1 pt-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[#a1a1aa] transition hover:text-white"
              >
                {copied ? <Check className="h-3 w-3 text-[#4ade80]" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? t('liveCloudCopiedBtn') : t('copilotCopyCode')}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="text-[#a1a1aa] transition hover:text-white"
              >
                {t('copilotDone')}
              </button>
            </div>
          </>
        ) : platformId === 'cloudflare' ? (
          <div className="flex items-center justify-between px-0.5 pt-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[#a1a1aa] transition hover:text-white"
            >
              {copied ? <Check className="h-3 w-3 text-[#4ade80]" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? t('liveCloudCopiedBtn') : t('copilotCopyCode')}</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-lg bg-white/10 px-2.5 py-1 font-medium text-white transition hover:bg-white/15"
            >
              {t('copilotDone')}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 py-2 text-[11.5px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>
                {copied
                  ? t('liveCloudCopiedBtn')
                  : isPromptHost
                    ? t('copilotCopyPrompt')
                    : t('copilotCopyCode')}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="shrink-0 rounded-xl px-2.5 py-2 text-[11px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
            >
              {t('copilotDone')}
            </button>
          </div>
        )}

        <p className="pt-0.5 text-center text-[10px] text-[#71717a]">
          {t('copilotReturnHint', { site: guide.siteKey })}
        </p>
      </div>
    </div>
  );
}
