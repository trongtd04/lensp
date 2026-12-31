import { useEffect, useState } from 'react';
import { Check, Copy, Sparkles, X } from 'lucide-react';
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

export function SetupGuideOverlay() {
  const { t } = useI18n();
  const [guide, setGuide] = useState<ActiveSetupGuide | null>(null);
  const [copied, setCopied] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const [hasTargetBox, setHasTargetBox] = useState(false);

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

  // Re-check periodically on SPA dashboards (Webflow/Framer/Wix/WPCode) whether a Head Code textarea appeared
  useEffect(() => {
    if (!guide) {
      setHasTargetBox(false);
      return;
    }
    const scan = () => {
      setHasTargetBox(Boolean(findCustomHeadTextarea(document)));
    };
    scan();
    const timer = window.setInterval(scan, 1500);
    return () => window.clearInterval(timer);
  }, [guide]);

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

  return (
    <div
      data-lensp-panel="setup-copilot"
      className="pointer-events-auto fixed right-5 bottom-5 z-[2147483647] w-[332px] overflow-hidden rounded-2xl border border-white/15 bg-[#161619]/96 p-3.5 text-[#f4f4f5] shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <img src={lenspLogoUrl} alt="LensP" className="h-5 w-5 shrink-0 rounded-md object-cover" />
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold text-white">
              {t('copilotTitle', { site: guide.siteKey })}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[#a1a1aa]">
              <HostBrandIcon platform={platformId} size={11} />
              <span className="truncate">{guide.platformLabel}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t('closeLabel')}
          className="rounded-md p-1 text-[#71717a] transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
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

      {/* Actions */}
      <div className="mt-2.5 flex flex-col gap-1.5">
        {hasTargetBox && !isPromptHost && (
          <button
            type="button"
            onClick={handleAutoFill}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 py-2 text-[11.5px] font-semibold text-white transition hover:bg-[#0071e3]"
          >
            {autoFilled ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{autoFilled ? t('copilotAutoFilled') : t('copilotAutoFill')}</span>
          </button>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[11px] font-semibold text-[#09090b] transition hover:bg-[#e4e4e7]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#16a34a]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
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
            className="shrink-0 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.1] hover:text-white"
          >
            {t('copilotDone')}
          </button>
        </div>

        <p className="pt-0.5 text-center text-[10px] text-[#71717a]">
          {t('copilotReturnHint', { site: guide.siteKey })}
        </p>
      </div>
    </div>
  );
}
