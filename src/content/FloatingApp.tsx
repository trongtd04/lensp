import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Code2,
  CopyPlus,
  CornerDownRight,
  EyeOff,
  Globe,
  GripVertical,
  Layers,
  Loader2,
  Palette,
  Pointer,
  X,
} from 'lucide-react';
import lenspLogoUrl from '../assets/lensp-logo.png';
import { BrandKitDrawer } from '../sidepanel/components/BrandKitDrawer';
import { ChangeQueuePM } from '../sidepanel/components/ChangeQueuePM';
import { ChangeQueueSWE } from '../sidepanel/components/ChangeQueueSWE';
import { ChatDrawer } from '../sidepanel/components/ChatDrawer';
import {
  FigmaInspector,
  type AttachedPromptChip,
  type FeaturePanelTab,
} from '../sidepanel/components/FigmaInspector';
import { PromptComposer } from '../sidepanel/components/PromptComposer';
import { RoleToggle, type UserRoleView } from '../sidepanel/components/RoleToggle';
import {
  DEFAULT_AI_VAULT,
  getActiveConnection,
  getProviderPreset,
  getWebAiTarget,
  resolveActiveModelOption,
  type AiCallRequest,
  type AiCallResponse,
  type AiVaultState,
  type FocusWebAiTabRequest,
  type LocalBridgeHealth,
  type LocalBridgeRequest,
  type LocalBridgeResponse,
  type OpenOrFocusWebAiRequest,
  type OpenOrFocusWebAiResponse,
  type PollWebAiStatusResponse,
  type ReadLatestWebAiReplyRequest,
} from '../types/ai';
import type { BrandKit } from '../types/brand-kit';
import type { ChangeStatus, ElementIdentity, StyleChangeItem, UIChangeSpec } from '../types/change-spec';
import {
  EMPTY_GITHUB_CONFIG,
  type GitHubConfig,
  type GitHubRequest,
  type GitHubResponse,
} from '../types/github';
import {
  EMPTY_LIVE_CLOUD_CONFIG,
  type LiveCloudConfig,
  type LiveCloudRequest,
  type LiveCloudResponse,
} from '../types/live-cloud';
import type { PickerStateSnapshot, SupportedCssProperty } from '../types/messages';
import { SUPPORTED_LOCALES, translate, useI18n } from '../utils/i18n';
import {
  EMPTY_PROJECT_REGISTRY,
  createProjectForSite,
  getSiteKey,
  isAutoRestrictedSite,
  type LensPProject,
  type ProjectRegistry,
} from '../types/project';
import type { DesignTokenSet } from '../types/tokens';
import {
  DEFAULT_COLOR_TOKENS,
  DEFAULT_RADIUS_TOKENS,
  DEFAULT_SPACING_TOKENS,
  DEFAULT_TYPOGRAPHY_TOKENS,
  matchTokenLabel,
  rgbToHex,
} from '../utils/default-tokens';
import {
  buildAiMarkdownPrompt,
  buildComponentDragSnippet,
  buildJsonExport,
  buildMultiComponentDragSnippet,
} from '../utils/prompt-builder';
import {
  buildFriendlyLabel,
  extractTextSnippet,
  generateStableSelector,
} from '../utils/selector';
import {
  applyBrandKitLiveToDocument,
  bindBrandKitToPageBaseline,
  buildBrandKitPromptContext,
  exportBrandKitToCss,
  patchBrandKitColorsInTsxSource,
  patchBrandKitIntoCssSource,
  resetBrandKitLiveFromDocument,
  scanWholeSiteBrandKit,
} from '../utils/brand-kit';
import {
  getPageKey,
  loadAiVault,
  loadBrandKit,
  loadChangeQueue,
  loadGitHubConfig,
  loadLiveCloudConfig,
  loadProjectRegistry,
  saveAiVault,
  saveBrandKit,
  saveChangeQueue,
  saveGitHubConfig,
  saveLiveCloudConfig,
  saveProjectRegistry,
  savePublishedOverrides,
} from '../utils/storage';
import {
  compileEditsToLiveCloudPayload,
  injectRawCssIntoHtmlOverrides,
  patchSourceAuto,
} from '../utils/tailwind-mapper';
import {
  applyAiLivePreview,
  extractCodeBlocksFromMarkdown,
  type AiCodeBlock,
  type AiLivePreviewHandle,
} from './ai-live-preview';
import type { DomPreviewEngine } from './dom-preview';
import type {
  CanvasResizeCommitPayload,
  ElementPickerController,
  InlineTextCommitPayload,
} from './picker';
import { scanPageDesignTokens } from './style-scanner';

export type FloatingUiVisibility = 'hidden' | 'minimized' | 'open';

interface FloatingAppProps {
  picker: ElementPickerController;
  previewEngine: DomPreviewEngine;
  visibility: FloatingUiVisibility;
  onVisibilityChange: (next: FloatingUiVisibility) => void;
  pickerSnapshot: PickerStateSnapshot;
}

interface ActivePointerDrag {
  chip: AttachedPromptChip;
  x: number;
  y: number;
  overPrompt: boolean;
}

type HistoryAction =
  | {
      kind: 'style';
      selector: string;
      pageUrl: string;
      identity: ElementIdentity;
      property: SupportedCssProperty;
      previousChange: StyleChangeItem | null;
      nextChange: StyleChangeItem;
    }
  | {
      kind: 'selection';
    }
  | {
      kind: 'chips';
      prevChips: AttachedPromptChip[];
      label: string;
    }
  | {
      kind: 'queue_snapshot';
      prevQueue: UIChangeSpec[];
      prevChips: AttachedPromptChip[];
      label: string;
    }
  | {
      kind: 'code_sync';
      prevQueue: UIChangeSpec[];
      prevChips: AttachedPromptChip[];
      filePath: string;
      label: string;
    }
  | {
      kind: 'github_sync';
      prevQueue: UIChangeSpec[];
      prevChips: AttachedPromptChip[];
      owner: string;
      repo: string;
      branch: string;
      files: { filePath: string; prevContent: string }[];
      label: string;
    }
  | {
      kind: 'live_cloud_sync';
      prevQueue: UIChangeSpec[];
      prevChips: AttachedPromptChip[];
      siteId: string;
      writeKey: string;
      workerUrl?: string;
      label: string;
    }
  | {
      kind: 'brand_kit';
      prevKit: BrandKit | null;
      syncedFiles?: string[];
      label: string;
    }
  | {
      kind: 'ai_preview';
      handle: AiLivePreviewHandle;
      prevQueue: UIChangeSpec[];
      label: string;
    };

type RedoAction =
  | {
      kind: 'style';
      selector: string;
      pageUrl: string;
      identity: ElementIdentity;
      property: SupportedCssProperty;
      previousChange: StyleChangeItem | null;
      nextChange: StyleChangeItem;
    }
  | {
      kind: 'chips';
      prevChips: AttachedPromptChip[];
      nextChips: AttachedPromptChip[];
      label: string;
    }
  | {
      kind: 'queue_snapshot';
      prevQueue: UIChangeSpec[];
      prevChips: AttachedPromptChip[];
      nextQueue: UIChangeSpec[];
      nextChips: AttachedPromptChip[];
      label: string;
    }
  | {
      kind: 'brand_kit';
      prevKit: BrandKit | null;
      nextKit: BrandKit | null;
      label: string;
    }
  | {
      kind: 'ai_preview';
      handle: AiLivePreviewHandle;
      prevQueue: UIChangeSpec[];
      nextQueue: UIChangeSpec[];
      label: string;
    };

function canonicalizeBoxShorthand(raw: string): string {
  const parts = raw
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => {
      if (/^0(?:px|rem|em|%)?$/.test(p)) return '0px';
      const m = p.match(/^(-?\d+(?:\.\d+)?)px$/);
      return m ? `${Math.round(Number(m[1]))}px` : p;
    });
  if (parts.length === 0) return '0px 0px 0px 0px';
  if (parts.length === 1) return `${parts[0]} ${parts[0]} ${parts[0]} ${parts[0]}`;
  if (parts.length === 2) return `${parts[0]} ${parts[1]} ${parts[0]} ${parts[1]}`;
  if (parts.length === 3) return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[1]}`;
  return parts.slice(0, 4).join(' ');
}

function canonicalizeShadow(raw: string): string {
  const v = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!v || v === 'none') return 'none';
  // Normalize rgb/rgba spacing and extract color token so Chrome's color-first matches CSS color-last
  const colorMatch = v.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i);
  const colorNorm = colorMatch ? colorMatch[0].replace(/\s*,\s*/g, ', ') : '';
  const withoutColor = v.replace(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi, '').trim();
  const lengths = withoutColor
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      if (/^0(?:px)?$/.test(tok)) return '0';
      return tok;
    });
  // Drop trailing 0px spread if 4 lengths where 4th is 0
  if (lengths.length === 4 && lengths[3] === '0') {
    lengths.pop();
  }
  return `${lengths.join(' ')} ${colorNorm}`.trim();
}

function normalizeCssValueForCompare(property: SupportedCssProperty, raw: string): string {
  const v = (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (property === 'textContent') {
    return (raw || '').trim();
  }
  if (property === 'textAlign') {
    if (v === 'start' || v === '-webkit-auto' || v === '') return 'left';
    if (v === 'end') return 'right';
    return v;
  }
  if (property === 'fontWeight') {
    if (v === 'normal' || v === '') return '400';
    if (v === 'bold') return '700';
    return v;
  }
  if (property === 'fontStyle') {
    return v || 'normal';
  }
  if (property === 'color' || property === 'backgroundColor') {
    if (v === '' || v === 'transparent' || v === 'rgba(0, 0, 0, 0)' || v === 'rgba(0,0,0,0)') {
      return 'transparent';
    }
    const hex = rgbToHex(v);
    return (hex || v).toLowerCase();
  }
  if (property === 'animation') {
    if (!v || v === 'none' || v.startsWith('none ')) return 'none';
    return v;
  }
  if (property === 'transition') {
    if (!v || v === 'none' || /^(?:all\s+)?0s(?:\s|$)/.test(v)) return 'none';
    return v;
  }
  if (property === 'backdropFilter') {
    if (!v || v === 'none' || v === 'blur(0px)' || v === 'blur(0)') return 'none';
    return v;
  }
  if (property === 'border') {
    if (!v || v === 'none' || /^0(?:px)?(?:\s|$)/.test(v)) return 'none';
    return v.replace(/rgba?\([^)]+\)/g, (m) => (rgbToHex(m) || m).toLowerCase());
  }
  if (property === 'boxShadow') {
    return canonicalizeShadow(v);
  }
  if (property === 'hoverEffect' || property === 'maxWidth') {
    if (!v || v === 'none') return 'none';
    return v;
  }
  if (property === 'display') {
    return v || 'block';
  }
  if (property === 'flexDirection') {
    return v || 'row';
  }
  if (property === 'justifyContent') {
    if (!v || v === 'normal' || v === 'start') return 'flex-start';
    if (v === 'end') return 'flex-end';
    return v;
  }
  if (property === 'alignItems') {
    if (!v || v === 'normal') return 'stretch';
    if (v === 'start') return 'flex-start';
    if (v === 'end') return 'flex-end';
    return v;
  }
  if (property === 'opacity') {
    const n = Number.parseFloat(v);
    return Number.isNaN(n) ? v : String(Math.round(n * 100) / 100);
  }
  if (property === 'padding' || property === 'borderRadius') {
    return canonicalizeBoxShorthand(v);
  }
  if (property === 'gap' || property === 'width' || property === 'height' || property === 'fontSize') {
    if (!v || v === 'normal' || /^0(?:px|rem|em)?$/.test(v)) return '0px';
    const m = v.match(/^(-?\d+(?:\.\d+)?)px$/);
    if (m) return `${Math.round(Number(m[1]))}px`;
    return v;
  }
  return v;
}

export function isEquivalentCssValue(
  property: SupportedCssProperty,
  before: string,
  after: string,
): boolean {
  // Handle sub-pixel computed floats (e.g. Chrome reports 357.328px while Inspector displays 357px)
  if (
    property === 'width' ||
    property === 'height' ||
    property === 'maxWidth' ||
    property === 'fontSize' ||
    property === 'gap'
  ) {
    const mb = (before || '').trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
    const ma = (after || '').trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
    if (mb && ma) {
      return Math.abs(Number(mb[1]) - Number(ma[1])) <= 0.6;
    }
  }
  return (
    normalizeCssValueForCompare(property, before) ===
    normalizeCssValueForCompare(property, after)
  );
}

const FALLBACK_TOKENS: DesignTokenSet = {
  pageOrigin: 'default',
  colors: DEFAULT_COLOR_TOKENS,
  spacing: DEFAULT_SPACING_TOKENS,
  radius: DEFAULT_RADIUS_TOKENS,
  typography: DEFAULT_TYPOGRAPHY_TOKENS,
  scannedAt: '',
};

/** Guard against overwriting src/App.tsx with a partial JSX snippet (prevents white-screen crashes) */
function isCompleteAppTsx(code: string): boolean {
  return (
    /\bimport\b/.test(code) &&
    /\b(function|const)\s+App\b/.test(code) &&
    /\breturn\s*\(/.test(code)
  );
}

export function FloatingApp({
  picker,
  previewEngine,
  visibility,
  onVisibilityChange,
  pickerSnapshot,
}: FloatingAppProps) {
  const { locale, setLocale, t } = useI18n();
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [role, setRole] = useState<UserRoleView>('pm');
  const [tokens, setTokens] = useState<DesignTokenSet>(FALLBACK_TOKENS);
  const [queue, setQueue] = useState<UIChangeSpec[]>([]);
  const [promptText, setPromptText] = useState('');
  const [attachedChips, setAttachedChips] = useState<AttachedPromptChip[]>([]);
  const [showLayers, setShowLayers] = useState(false);
  const [showBrandKit, setShowBrandKit] = useState(false);
  const [guideCollapsed, setGuideCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('lensp_guide_collapsed_v1') === '1';
    } catch {
      return false;
    }
  });
  const toggleGuideCollapsed = () => {
    setGuideCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('lensp_guide_collapsed_v1', next ? '1' : '0');
      } catch {
        // Ignore storage restrictions on sandboxed pages
      }
      return next;
    });
  };
  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
  const [brandKitDirty, setBrandKitDirty] = useState(false);
  const [scanningBrandKit, setScanningBrandKit] = useState(false);
  const [syncingBrandKit, setSyncingBrandKit] = useState(false);
  const [requestedFeatureTab, setRequestedFeatureTab] = useState<{
    tab: FeaturePanelTab;
    seq: number;
  } | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActivePointerDrag | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [aiVault, setAiVault] = useState<AiVaultState>(DEFAULT_AI_VAULT);
  const [registry, setRegistry] = useState<ProjectRegistry>(EMPTY_PROJECT_REGISTRY);
  const [envMode, setEnvMode] = useState<'preview' | 'local' | 'github' | 'live_cloud'>('preview');
  const [githubConfig, setGithubConfig] = useState<GitHubConfig>(EMPTY_GITHUB_CONFIG);
  const [liveCloudConfig, setLiveCloudConfig] = useState<LiveCloudConfig>(EMPTY_LIVE_CLOUD_CONFIG);
  const [bridgeHealth, setBridgeHealth] = useState<LocalBridgeHealth>({ online: false });
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [syncingCode, setSyncingCode] = useState(false);
  const [syncElapsedSec, setSyncElapsedSec] = useState(0);
  const [syncStageText, setSyncStageText] = useState('');
  const [deployWarning, setDeployWarning] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<
    { kind: 'queue' } | { kind: 'brand_kit'; kit: BrandKit } | null
  >(null);
  const [aiElapsedSec, setAiElapsedSec] = useState(0);
  const [aiError, setAiError] = useState<string | null>(null);
  const cancelPollRef = useRef(false);
  const codeSyncRestoreTimerRef = useRef<number | null>(null);
  const undoInFlightRef = useRef(false);
  const undoStackRef = useRef<HistoryAction[]>([]);
  const redoStackRef = useRef<RedoAction[]>([]);
  const activeAiPreviewsRef = useRef<AiLivePreviewHandle[]>([]);
  const lastBrandUndoPushRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const promptBoxRef = useRef<HTMLDivElement | null>(null);
  const siteKey = getSiteKey(window.location.href);
  const autoRestricted = isAutoRestrictedSite(window.location.href);
  const isSiteDisabled = autoRestricted;
  const activeProjectId = registry.siteBindings[siteKey];
  const activeProject: LensPProject | null = activeProjectId
    ? (registry.projects[activeProjectId] ?? null)
    : null;
  const allProjects = Object.values(registry.projects).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const rawGitHubBinding = githubConfig.siteRepos[siteKey] ?? null;
  const activeGitHubBinding = rawGitHubBinding?.verifiedAt ? rawGitHubBinding : null;
  const rawLiveCloudBinding = liveCloudConfig.sites[siteKey] ?? null;
  const activeLiveCloudBinding = rawLiveCloudBinding?.verifiedAt ? rawLiveCloudBinding : null;
  const activeSyncMode: 'none' | 'local' | 'github' | 'live_cloud' =
    envMode === 'local' && bridgeHealth.online
      ? 'local'
      : envMode === 'live_cloud' && activeLiveCloudBinding
        ? 'live_cloud'
        : envMode === 'github' && activeGitHubBinding && githubConfig.token
          ? 'github'
          : 'none';

  const pushHistory = useCallback((action: HistoryAction) => {
    undoStackRef.current.push(action);
    redoStackRef.current = [];
    if (undoStackRef.current.length > 60) {
      undoStackRef.current.shift();
    }
  }, []);

  useEffect(() => {
    picker.setOnSelectionHistoryPushed(() => {
      pushHistory({ kind: 'selection' });
    });
    return () => {
      picker.setOnSelectionHistoryPushed(null);
    };
  }, [picker, pushHistory]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 1500);
  }, []);

  const handleSelectQueueItem = useCallback(
    (selector: string, focusProperty?: SupportedCssProperty) => {
      const ok = picker.selectBySelector(selector);
      if (!ok) {
        showToast('Element not found on the current page.');
        return;
      }
      let nextTab: FeaturePanelTab = null;
      if (focusProperty === 'animation' || focusProperty === 'transition') {
        nextTab = 'motion';
      } else if (
        focusProperty === 'hoverEffect' ||
        focusProperty === 'backdropFilter' ||
        focusProperty === 'boxShadow' ||
        focusProperty === 'opacity'
      ) {
        nextTab = 'effect';
      } else if (
        focusProperty === 'display' ||
        focusProperty === 'flexDirection' ||
        focusProperty === 'justifyContent' ||
        focusProperty === 'alignItems'
      ) {
        nextTab = 'autolayout';
      }
      if (nextTab) {
        setRequestedFeatureTab((prev) => ({ tab: nextTab, seq: (prev?.seq ?? 0) + 1 }));
      }
    },
    [picker, showToast],
  );

  const pageKey = getPageKey(window.location.href);

  const rescanTokens = useCallback(() => {
    setTokens(scanPageDesignTokens(document));
  }, []);

  const checkBridgeHealth = useCallback(async () => {
    try {
      const res = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
        type: 'BRIDGE_HEALTH',
      });
      if (res?.ok) {
        setBridgeHealth({
          online: true,
          projectName: res.projectName,
          workspace: res.workspace,
          files: res.files,
        });
        // Auto-activate Local Code mode when user opens LensP on localhost and bridge is running
        const host = window.location.hostname;
        if (host === 'localhost' || host === '127.0.0.1') {
          setEnvMode('local');
        }
        return;
      }
    } catch {
      // Offline
    }
    setBridgeHealth({ online: false });
  }, []);

  const mergeBrandKitIntoTokens = useCallback((kit: BrandKit) => {
    setTokens((prev) => ({
      ...prev,
      colors: [
        ...kit.colors.map((c) => ({
          name: c.label,
          cssVariable: c.cssVar,
          category: 'color' as const,
          value: c.value,
          source: 'auto-detected' as const,
        })),
        ...prev.colors.filter(
          (p) => !kit.colors.some((c) => c.value.toUpperCase() === p.value.toUpperCase()),
        ),
      ],
      radius: [
        ...kit.radii.map((r) => ({
          name: r.label,
          cssVariable: r.cssVar,
          category: 'radius' as const,
          value: r.value,
          source: 'auto-detected' as const,
        })),
        ...prev.radius,
      ],
    }));
  }, []);

  const handleChangeBrandKit = useCallback(
    (next: BrandKit, markDirty = true) => {
      const now = Date.now();
      // Debounce rapid color-picker drags so 1 drag = 1 clean Ctrl+Z step
      if (now - lastBrandUndoPushRef.current > 800) {
        pushHistory({
          kind: 'brand_kit',
          prevKit: brandKit ? structuredClone(brandKit) : null,
          label: 'Brand Kit update',
        });
        lastBrandUndoPushRef.current = now;
      }
      const bound = next.colors.some((c) => !c.originalValue)
        ? bindBrandKitToPageBaseline(next, document)
        : next;
      setBrandKit(bound);
      setBrandKitDirty(markDirty);
      applyBrandKitLiveToDocument(bound, document);
      mergeBrandKitIntoTokens(bound);
    },
    [brandKit, mergeBrandKitIntoTokens, pushHistory],
  );

  const handleScanWholeSiteBrandKit = useCallback(async () => {
    setScanningBrandKit(true);
    try {
      const scanned = await scanWholeSiteBrandKit(siteKey, document);
      setBrandKit(scanned);
      setBrandKitDirty(false);
      mergeBrandKitIntoTokens(scanned);
      await saveBrandKit(siteKey, scanned);
      showToast(
        `Scanned ${scanned.colors.length} colors across ${scanned.scannedPagesCount ?? 1} page(s) (0 tokens)`,
      );
    } finally {
      setScanningBrandKit(false);
    }
  }, [mergeBrandKitIntoTokens, showToast, siteKey]);

  const handleSaveAndSyncBrandKit = useCallback(
    async (kit: BrandKit) => {
      setSyncingBrandKit(true);
      try {
        applyBrandKitLiveToDocument(kit, document);
        mergeBrandKitIntoTokens(kit);
        await saveBrandKit(siteKey, kit);

        // Live Cloud 1-Second Brand Kit Sync (works on ANY website with 1-line script!)
        if (envMode === 'live_cloud' && activeLiveCloudBinding) {
          const boundKit = kit.colors.some((c) => !c.originalValue)
            ? bindBrandKitToPageBaseline(kit, document)
            : kit;
          const cssChunks: string[] = [exportBrandKitToCss(boundKit)];
          const brandNodes = Array.from(
            document.querySelectorAll<HTMLElement>(
              '[data-lensp-brand-bg], [data-lensp-brand-text], [data-lensp-brand-border], [data-lensp-brand-font], [data-lensp-brand-radius]',
            ),
          ).slice(0, 120);
          for (const node of brandNodes) {
            const sel = generateStableSelector(node);
            if (!sel || /<\/style/i.test(sel)) continue;
            const decls: string[] = [];
            if (node.dataset.lenspBrandBg) {
              const c = boundKit.colors.find((x) => x.id === node.dataset.lenspBrandBg);
              if (c) decls.push(`background-color: var(${c.cssVar}) !important;`);
            }
            if (node.dataset.lenspBrandText) {
              const c = boundKit.colors.find((x) => x.id === node.dataset.lenspBrandText);
              if (c) decls.push(`color: var(${c.cssVar}) !important;`);
            }
            if (node.dataset.lenspBrandBorder) {
              const c = boundKit.colors.find((x) => x.id === node.dataset.lenspBrandBorder);
              if (c) decls.push(`border-color: var(${c.cssVar}) !important;`);
            }
            if (node.dataset.lenspBrandFont) {
              const f = boundKit.fontSizes.find((x) => x.id === node.dataset.lenspBrandFont);
              if (f) decls.push(`font-size: var(${f.cssVar}) !important;`);
            }
            if (node.dataset.lenspBrandRadius) {
              const r = boundKit.radii.find((x) => x.id === node.dataset.lenspBrandRadius);
              if (r) decls.push(`border-radius: var(${r.cssVar}) !important;`);
            }
            if (decls.length > 0) cssChunks.push(`${sel} { ${decls.join(' ')} }`);
          }

          const res = await chrome.runtime.sendMessage<LiveCloudRequest, LiveCloudResponse>({
            type: 'LIVE_CLOUD_PUBLISH',
            workerUrl: liveCloudConfig.workerUrl,
            siteId: activeLiveCloudBinding.siteId,
            writeKey: activeLiveCloudBinding.writeKey,
            css: cssChunks.join('\n'),
            texts: [],
            htmls: [],
            merge: true,
          });
          if (!res?.ok) {
            showToast(res?.error || t('toastLiveFailed'));
            return;
          }
          pushHistory({
            kind: 'live_cloud_sync',
            prevQueue: queue,
            prevChips: attachedChips,
            siteId: activeLiveCloudBinding.siteId,
            writeKey: activeLiveCloudBinding.writeKey,
            workerUrl: liveCloudConfig.workerUrl,
            label: 'Live Cloud Brand Kit',
          });
          const postSyncKit: BrandKit = {
            ...boundKit,
            colors: boundKit.colors.map((c) => ({ ...c, originalValue: c.value })),
          };
          setBrandKit(postSyncKit);
          setBrandKitDirty(false);
          await saveBrandKit(siteKey, postSyncKit);
          showToast(t('toastLiveBrandPublished', { v: res.version ?? 1 }));
          return;
        }

        // GitHub Live Brand Kit Sync (commits CSS variables + color updates straight to repo!)
        if (envMode === 'github' && activeGitHubBinding && githubConfig.token) {
          const { owner, repo, branch, publishMode } = activeGitHubBinding;
          const boundKit = kit.colors.some((c) => !c.originalValue)
            ? bindBrandKitToPageBaseline(kit, document)
            : kit;
          const listRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'GITHUB_LIST_FILES',
            token: githubConfig.token,
            owner,
            repo,
            branch,
          });
          const repoFiles = listRes?.ok && listRes.files ? listRes.files : [];
          let targetBranch = branch;
          let createdBranch: string | null = null;

          const ensureTargetBranch = async (): Promise<string | null> => {
            if (publishMode !== 'pr') return branch;
            if (createdBranch) return createdBranch;
            const newBr = `lensp/brand-kit-${Date.now().toString(36)}`;
            const brRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
              type: 'GITHUB_CREATE_BRANCH',
              token: githubConfig.token,
              owner,
              repo,
              baseBranch: branch,
              newBranch: newBr,
            });
            if (!brRes?.ok) {
              showToast(brRes?.error || 'Could not create Safe PR branch');
              return null;
            }
            createdBranch = newBr;
            targetBranch = newBr;
            return newBr;
          };

          const revertedFiles: { filePath: string; prevContent: string }[] = [];
          const cssFile =
            repoFiles.find((f) => /(?:^|\/)(?:index|globals|styles|app)\.css$/i.test(f)) ??
            repoFiles.find((f) => f.endsWith('.css'));

          if (cssFile) {
            const readRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
              type: 'GITHUB_READ_FILE',
              token: githubConfig.token,
              owner,
              repo,
              branch: targetBranch,
              filePath: cssFile,
            });
            if (readRes?.ok && typeof readRes.content === 'string') {
              const patched = patchBrandKitIntoCssSource(readRes.content, boundKit);
              if (patched !== readRes.content) {
                const br = await ensureTargetBranch();
                if (!br) return;
                const writeRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
                  type: 'GITHUB_WRITE_FILE',
                  token: githubConfig.token,
                  owner,
                  repo,
                  branch: br,
                  filePath: cssFile,
                  content: patched,
                  message: `style(lensp): sync Brand Kit tokens to ${cssFile}`,
                });
                if (writeRes?.ok) {
                  revertedFiles.push({ filePath: cssFile, prevContent: readRes.content });
                }
              }
            }
          }

          const codeFiles = repoFiles
            .filter((f) => /\.(tsx|jsx|html)$/i.test(f))
            .slice(0, 6);
          for (const filePath of codeFiles) {
            const readRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
              type: 'GITHUB_READ_FILE',
              token: githubConfig.token,
              owner,
              repo,
              branch: targetBranch,
              filePath,
            });
            if (readRes?.ok && typeof readRes.content === 'string') {
              const { updated, replacements } = patchBrandKitColorsInTsxSource(
                readRes.content,
                boundKit,
              );
              if (replacements > 0) {
                const br = await ensureTargetBranch();
                if (!br) return;
                const writeRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
                  type: 'GITHUB_WRITE_FILE',
                  token: githubConfig.token,
                  owner,
                  repo,
                  branch: br,
                  filePath,
                  content: updated,
                  message: `style(lensp): sync Brand Kit colors in ${filePath}`,
                });
                if (writeRes?.ok) {
                  revertedFiles.push({ filePath, prevContent: readRes.content });
                }
              }
            }
          }

          if (revertedFiles.length > 0) {
            if (publishMode === 'pr' && createdBranch) {
              const prRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
                type: 'GITHUB_CREATE_PR',
                token: githubConfig.token,
                owner,
                repo,
                headBranch: createdBranch,
                baseBranch: branch,
                title: `style(lensp): Brand Kit update (${revertedFiles.length} files)`,
                body: `Updated Brand Kit tokens via **LensP** on \`${siteKey}\`.\n\nModified files:\n${revertedFiles.map((f) => `- \`${f.filePath}\``).join('\n')}`,
              });
              showToast(
                prRes?.ok && prRes.prNumber
                  ? `Opened Safe PR #${prRes.prNumber} on ${owner}/${repo}!`
                  : `Pushed Brand Kit to branch ${createdBranch}`,
              );
            } else {
              pushHistory({
                kind: 'github_sync',
                prevQueue: queue,
                prevChips: attachedChips,
                owner,
                repo,
                branch: targetBranch,
                files: revertedFiles,
                label: 'GitHub Brand Kit Sync',
              });
              showToast(
                `Published Brand Kit to ${owner}/${repo} (${revertedFiles.length} files · Ctrl+Z to revert)`,
              );
            }
            const postSyncKit: BrandKit = {
              ...boundKit,
              colors: boundKit.colors.map((c) => ({ ...c, originalValue: c.value })),
            };
            setBrandKit(postSyncKit);
            setBrandKitDirty(false);
            await saveBrandKit(siteKey, postSyncKit);
            return;
          }
        }

        if (envMode === 'local' && bridgeHealth.online) {
          const boundKit = kit.colors.some((c) => !c.originalValue)
            ? bindBrandKitToPageBaseline(kit, document)
            : kit;
          const writtenPaths: string[] = [];

          const cssFile =
            bridgeHealth.files?.find((f) => /(?:^|\/)(?:index|globals|app)\.css$/i.test(f)) ??
            bridgeHealth.files?.find((f) => f.endsWith('.css'));
          if (cssFile) {
            const readRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
              type: 'BRIDGE_READ_FILE',
              filePath: cssFile,
            });
            if (readRes?.ok && typeof readRes.content === 'string') {
              const patched = patchBrandKitIntoCssSource(readRes.content, boundKit);
              const writeRes = await chrome.runtime.sendMessage<
                LocalBridgeRequest,
                LocalBridgeResponse
              >({
                type: 'BRIDGE_WRITE_FILE',
                filePath: cssFile,
                content: patched,
              });
              if (writeRes?.ok) writtenPaths.push(cssFile);
            }
          }

          // Also update hardcoded hex colors in project TSX/JSX files so Vite hot-reloads the new Brand Kit for real!
          const tsxFiles = (bridgeHealth.files ?? [])
            .filter((f) => /\.(tsx|jsx)$/i.test(f))
            .slice(0, 8);
          for (const filePath of tsxFiles) {
            const readRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
              type: 'BRIDGE_READ_FILE',
              filePath,
            });
            if (readRes?.ok && typeof readRes.content === 'string') {
              const { updated, replacements } = patchBrandKitColorsInTsxSource(
                readRes.content,
                boundKit,
              );
              if (replacements > 0) {
                const writeRes = await chrome.runtime.sendMessage<
                  LocalBridgeRequest,
                  LocalBridgeResponse
                >({
                  type: 'BRIDGE_WRITE_FILE',
                  filePath,
                  content: updated,
                });
                if (writeRes?.ok) writtenPaths.push(filePath);
              }
            }
          }

          if (writtenPaths.length > 0) {
            pushHistory({
              kind: 'brand_kit',
              prevKit: brandKit ? structuredClone(brandKit) : null,
              syncedFiles: writtenPaths,
              label: 'Brand Kit code sync',
            });
            // Reset originalValue -> value after syncing to source so future edits remap cleanly
            const postSyncKit: BrandKit = {
              ...boundKit,
              colors: boundKit.colors.map((c) => ({ ...c, originalValue: c.value })),
            };
            setBrandKit(postSyncKit);
            setBrandKitDirty(false);
            await saveBrandKit(siteKey, postSyncKit);
            showToast(`Synced Brand Kit to ${writtenPaths.length} file(s)! (Ctrl+Z to undo)`);
            return;
          }
        }
        setBrandKitDirty(false);
        showToast('Saved Brand Kit for this project!');
      } finally {
        setSyncingBrandKit(false);
      }
    },
    [
      activeGitHubBinding,
      activeLiveCloudBinding,
      attachedChips,
      brandKit,
      bridgeHealth.files,
      bridgeHealth.online,
      envMode,
      githubConfig.token,
      liveCloudConfig.workerUrl,
      mergeBrandKitIntoTokens,
      pushHistory,
      queue,
      showToast,
      siteKey,
      t,
    ],
  );

  useEffect(() => {
    if (visibility === 'open') {
      rescanTokens();
      // Self-healing on every page load: always reflect the live page's true colors
      // instead of silently resurrecting a stale draft kit from chrome.storage.local!
      void (async () => {
        const [savedKit, freshKit] = await Promise.all([
          loadBrandKit(siteKey),
          scanWholeSiteBrandKit(siteKey, document),
        ]);
        const savedPrimary = savedKit?.colors[0]?.value?.toUpperCase();
        const freshPrimary = freshKit.colors[0]?.value?.toUpperCase();
        const savedBg = savedKit?.colors[1]?.value?.toUpperCase();
        const freshBg = freshKit.colors[1]?.value?.toUpperCase();
        const stillMatchesPage =
          Boolean(savedKit) && savedPrimary === freshPrimary && savedBg === freshBg;

        const resolved = stillMatchesPage && savedKit ? savedKit : freshKit;
        setBrandKit(resolved);
        setBrandKitDirty(false);
        mergeBrandKitIntoTokens(resolved);
        if (!stillMatchesPage) {
          await saveBrandKit(siteKey, freshKit);
        }
      })();
      void loadChangeQueue(pageKey).then((savedItems) => {
        setQueue(savedItems);
        // Re-apply persisted draft preview changes after F5 so live DOM stays 100% synced with Queue
        if (savedItems.length > 0) {
          savedItems.forEach((spec) => {
            spec.changes.forEach((chg) => {
              previewEngine.apply(
                spec.element.selector,
                chg.property as SupportedCssProperty,
                chg.cssAfter,
                document,
              );
            });
          });
          picker.refreshSelectedOverlay(false);
        }
      });
      void loadAiVault().then(setAiVault);
      void loadProjectRegistry().then(setRegistry);
      void checkBridgeHealth();
    } else {
      // Clean up active picker / selection box & crosshair cursor whenever LensP is hidden or minimized
      picker.setEnabled(false);
      picker.clearSelection(false);
    }
  }, [checkBridgeHealth, pageKey, picker, previewEngine, rescanTokens, visibility]);

  useEffect(() => {
    picker.setLeftSafeMargin(showChatDrawer ? 380 : 8);
  }, [picker, showChatDrawer]);

  const commitRegistry = useCallback(async (next: ProjectRegistry, toast?: string) => {
    setRegistry(next);
    await saveProjectRegistry(next);
    if (toast) showToast(toast);
  }, [showToast]);

  /** Auto-creates a project named after the current website if user edits/sends while in "No Project" */
  const ensureProjectForCurrentSite = useCallback(
    async (baseRegistry: ProjectRegistry): Promise<{ registry: ProjectRegistry; project: LensPProject }> => {
      const boundId = baseRegistry.siteBindings[siteKey];
      if (boundId && baseRegistry.projects[boundId]) {
        return { registry: baseRegistry, project: baseRegistry.projects[boundId] };
      }
      const created = createProjectForSite(window.location.href, siteKey);
      const next: ProjectRegistry = {
        ...baseRegistry,
        projects: { ...baseRegistry.projects, [created.id]: created },
        siteBindings: { ...baseRegistry.siteBindings, [siteKey]: created.id },
      };
      await commitRegistry(next, `Created project "${created.name}"`);
      return { registry: next, project: created };
    },
    [commitRegistry, siteKey],
  );

  const isPointOverPromptBox = (x: number, y: number): boolean => {
    const rect = promptBoxRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return x >= rect.left - 12 && x <= rect.right + 12 && y >= rect.top - 12 && y <= rect.bottom + 12;
  };

  const startGlobalDrag = useCallback(
    (chip: AttachedPromptChip, initialX: number, initialY: number, alreadyMoved = false) => {
      let moved = alreadyMoved;
      if (alreadyMoved) {
        setActiveDrag({
          chip,
          x: initialX,
          y: initialY,
          overPrompt: isPointOverPromptBox(initialX, initialY),
        });
      }

      const onMove = (e: PointerEvent) => {
        if (!moved && Math.hypot(e.clientX - initialX, e.clientY - initialY) < 4) return;
        moved = true;
        setActiveDrag({
          chip,
          x: e.clientX,
          y: e.clientY,
          overPrompt: isPointOverPromptBox(e.clientX, e.clientY),
        });
      };

      const onUp = (e: PointerEvent) => {
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        if (moved && isPointOverPromptBox(e.clientX, e.clientY)) {
          setAttachedChips((prev) => {
            pushHistory({ kind: 'chips', prevChips: prev, label: 'drop chip to Prompt' });
            return [...prev, chip];
          });
        }
        setActiveDrag(null);
      };

      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
    },
    [],
  );

  // Bulletproof Pointer Drag & Drop (works 100% inside Shadow DOM even while Pointer Mode is ON)
  const handleStartPointerDrag = (chip: AttachedPromptChip, startEvent: React.PointerEvent) => {
    if (startEvent.button !== 0) return;
    startEvent.preventDefault();
    startEvent.stopPropagation();
    startGlobalDrag(chip, startEvent.clientX, startEvent.clientY, false);
  };

  // Allow grabbing & dragging selected component(s) directly off the webpage into the bottom Prompt box
  useEffect(() => {
    picker.setOnDragSelectedFromPage((x, y) => {
      const snap = picker.getSnapshot();
      const list = snap.selectedList;
      if (list.length === 0) return;
      const chip: AttachedPromptChip =
        list.length > 1
          ? {
              id: `comp_multi_${Date.now().toString(36)}`,
              label: `${list.length} components selected`,
              snippet: buildMultiComponentDragSnippet(list),
              kind: 'component',
            }
          : {
              id: `comp_${Date.now().toString(36)}`,
              label: `Component: ${list[0].identity.friendlyLabel}`,
              snippet: buildComponentDragSnippet(list[0]),
              kind: 'component',
            };
      startGlobalDrag(chip, x, y, true);
    });
    return () => {
      picker.setOnDragSelectedFromPage(null);
    };
  }, [picker, startGlobalDrag]);

  const persistQueue = useCallback(
    (updater: (prev: UIChangeSpec[]) => UIChangeSpec[]) => {
      setQueue((prev) => {
        const next = updater(prev);
        void saveChangeQueue(pageKey, next);
        return next;
      });
    },
    [pageKey],
  );

  const handleTogglePointerMode = () => {
    if (isSiteDisabled) return;
    picker.setEnabled(!pickerSnapshot.enabled, 'click');
  };

  const handleHideCompletely = () => {
    picker.setEnabled(false);
    picker.clearSelection();
    onVisibilityChange('hidden');
  };

  const handleMinimize = () => {
    picker.setEnabled(false);
    onVisibilityChange('minimized');
  };

  const applyStyleChange = useCallback(
    (
      targetIdentity: {
        friendlyLabel: string;
        tagName: string;
        selector: string;
        textSnippet: string;
      },
      pageUrl: string,
      property: SupportedCssProperty,
      value: string,
      tokenName?: string,
    ) => {
      if (isSiteDisabled) return;

      // Auto-create project named after the website if user starts editing in "No Project"
      if (!activeProject) {
        void ensureProjectForCurrentSite(registry);
      }

      const preview = previewEngine.apply(targetIdentity.selector, property, value, document);
      if (!preview) return;

      // If user changed the property back to its original value (e.g. Left -> Center -> Left),
      // cleanly revert the DOM preview and remove it from Pending Changes so Publish Live disappears!
      if (isEquivalentCssValue(property, preview.cssBefore, preview.cssAfter)) {
        previewEngine.revert(targetIdentity.selector, property, document);
        picker.refreshSelectedOverlay();
        persistQueue((prev) =>
          prev
            .map((item) =>
              item.element.selector === targetIdentity.selector
                ? { ...item, changes: item.changes.filter((c) => c.property !== property) }
                : item,
            )
            .filter((item) => item.changes.length > 0),
        );
        return;
      }

      picker.refreshSelectedOverlay();

      const categoryTokens =
        property === 'color' || property === 'backgroundColor'
          ? tokens.colors
          : property === 'padding'
            ? tokens.spacing
            : property === 'borderRadius'
              ? tokens.radius
              : tokens.typography;

      const tokenBefore = matchTokenLabel(preview.cssBefore, categoryTokens);
      const tokenAfter = tokenName ? `${tokenName} (${value})` : value;

      persistQueue((prev) => {
        const existingIdx = prev.findIndex(
          (item) => item.element.selector === targetIdentity.selector,
        );

        const previousChange =
          existingIdx >= 0
            ? (prev[existingIdx].changes.find((c) => c.property === property) ?? null)
            : null;

        const nextChange: StyleChangeItem = {
          property,
          tokenBefore,
          tokenAfter,
          cssBefore: preview.cssBefore,
          cssAfter: preview.cssAfter,
        };

        pushHistory({
          kind: 'style',
          selector: targetIdentity.selector,
          pageUrl,
          identity: targetIdentity,
          property,
          previousChange,
          nextChange,
        });

        if (existingIdx >= 0) {
          const copy = [...prev];
          const target = { ...copy[existingIdx] };
          const propIdx = target.changes.findIndex((c) => c.property === property);
          if (propIdx >= 0) {
            target.changes = target.changes.map((c, i) => (i === propIdx ? nextChange : c));
          } else {
            target.changes = [...target.changes, nextChange];
          }
          copy[existingIdx] = target;
          return copy;
        }

        const newSpec: UIChangeSpec = {
          id: `chg_${String(prev.length + 1).padStart(3, '0')}_${Date.now().toString(36)}`,
          pageUrl,
          element: targetIdentity,
          changes: [nextChange],
          uxRationale: '',
          status: 'draft',
          createdAt: new Date().toISOString(),
        };
        return [...prev, newSpec];
      });
    },
    [
      activeProject,
      ensureProjectForCurrentSite,
      isSiteDisabled,
      persistQueue,
      picker,
      previewEngine,
      pushHistory,
      registry,
      tokens,
    ],
  );

  const handleApplyValue = (
    property: SupportedCssProperty,
    value: string,
    tokenName?: string,
  ) => {
    const selected = pickerSnapshot.selected;
    if (!selected) return;
    applyStyleChange(selected.identity, selected.pageUrl, property, value, tokenName);
  };

  useEffect(() => {
    picker.setOnCanvasResizeCommit((payload: CanvasResizeCommitPayload) => {
      applyStyleChange(
        {
          friendlyLabel: buildFriendlyLabel(payload.targetElement),
          tagName: payload.targetElement.tagName.toLowerCase(),
          selector: payload.selector,
          textSnippet: extractTextSnippet(payload.targetElement, 80),
        },
        window.location.href,
        payload.property,
        payload.value,
        payload.tokenName,
      );
      showToast(
        payload.tokenName
          ? `Updated ${payload.tokenName} (${payload.value}) · Click Save/Publish`
          : `Updated ${payload.property}: ${payload.value} · Click Save/Publish`,
      );
    });
    picker.setOnInlineTextCommit((payload: InlineTextCommitPayload) => {
      const previewSnippet =
        payload.after.length > 36 ? `${payload.after.slice(0, 35)}…` : payload.after;
      applyStyleChange(
        {
          friendlyLabel: buildFriendlyLabel(payload.targetElement),
          tagName: payload.targetElement.tagName.toLowerCase(),
          selector: payload.selector,
          textSnippet: extractTextSnippet(payload.targetElement, 80),
        },
        window.location.href,
        'textContent',
        payload.after,
        previewSnippet,
      );
      showToast(`Updated text · Click Save/Publish`);
    });
    return () => {
      picker.setOnCanvasResizeCommit(null);
      picker.setOnInlineTextCommit(null);
    };
  }, [applyStyleChange, picker, showToast]);

  useEffect(() => {
    void Promise.all([loadLiveCloudConfig(), loadGitHubConfig()]).then(([liveCfg, ghCfg]) => {
      setLiveCloudConfig(liveCfg);
      setGithubConfig(ghCfg);
      const isLocalhost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(siteKey);
      if (isLocalhost) return;

      const liveSite = liveCfg.sites[siteKey];
      if (liveSite?.verifiedAt) {
        const scriptPresent =
          document.documentElement.getAttribute('data-lensp-live-site') === liveSite.siteId ||
          Boolean(document.querySelector(`script[src*="/s/${liveSite.siteId}.js"]`));
        if (scriptPresent) {
          setEnvMode('live_cloud');
          return;
        }
      }
      if (ghCfg.token && ghCfg.siteRepos[siteKey]?.verifiedAt) {
        setEnvMode('github');
      }
    });
  }, [siteKey]);

  // Tick elapsed seconds while Sync Code / Publish Live is running (AI-thinking style feedback)
  useEffect(() => {
    if (!syncingCode) {
      setSyncElapsedSec(0);
      return;
    }
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      setSyncElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [syncingCode]);

  // Clear any legacy browser-only local overrides on load so F5 ALWAYS reflects the real deployed site
  useEffect(() => {
    void savePublishedOverrides(siteKey, null);
  }, [siteKey]);

  const handleSaveGitHubConfig = useCallback(
    async (next: GitHubConfig, toast?: string) => {
      setGithubConfig(next);
      await saveGitHubConfig(next);
      if (toast) showToast(toast);
    },
    [showToast],
  );

  const handleSaveLiveCloudConfig = useCallback(
    async (next: LiveCloudConfig, toast?: string) => {
      setLiveCloudConfig(next);
      await saveLiveCloudConfig(next);
      if (toast) showToast(toast);
    },
    [showToast],
  );

  const handleSyncQueueToLocalCode = useCallback(async () => {
    if (queue.length === 0 || syncingCode) return;

    // Mode 0: LensP Live Cloud (Instant 1-Second Global Deploy for ANY website!)
    if (envMode === 'live_cloud' && activeLiveCloudBinding) {
      setSyncingCode(true);
      setSyncStageText(t('stageLivePublishing', { site: siteKey }));
      try {
        const payload = compileEditsToLiveCloudPayload(
          queue.map((q) => ({ selector: q.element.selector, changes: q.changes })),
          activeAiPreviewsRef.current,
        );
        if (payload.totalCount === 0) {
          showToast(t('toastLiveNoChanges'));
          return;
        }
        const res = await chrome.runtime.sendMessage<LiveCloudRequest, LiveCloudResponse>({
          type: 'LIVE_CLOUD_PUBLISH',
          workerUrl: liveCloudConfig.workerUrl,
          siteId: activeLiveCloudBinding.siteId,
          writeKey: activeLiveCloudBinding.writeKey,
          css: payload.css,
          texts: payload.texts,
          htmls: payload.htmls,
          merge: true,
        });
        if (!res?.ok) {
          showToast(res?.error || t('toastLiveFailed'));
          return;
        }
        pushHistory({
          kind: 'live_cloud_sync',
          prevQueue: queue,
          prevChips: attachedChips,
          siteId: activeLiveCloudBinding.siteId,
          writeKey: activeLiveCloudBinding.writeKey,
          workerUrl: liveCloudConfig.workerUrl,
          label: 'Live Cloud Publish',
        });
        activeAiPreviewsRef.current = [];
        setDeployWarning(null);
        persistQueue(() => []);
        picker.refreshSelectedOverlay();
        showToast(
          t('toastLivePublished', { n: payload.totalCount, v: res.version ?? 1 }),
        );
      } finally {
        setSyncingCode(false);
        setSyncStageText('');
      }
      return;
    }

    // Mode A: GitHub Live Publish (Direct to branch OR Safe PR + AI Smart Patch Fallback!)
    if (envMode === 'github' && activeGitHubBinding && githubConfig.token) {
      setSyncingCode(true);
      setSyncStageText(`Connecting to ${activeGitHubBinding.owner}/${activeGitHubBinding.repo}...`);
      try {
        const { owner, repo, branch, publishMode } = activeGitHubBinding;
        const listRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
          type: 'GITHUB_LIST_FILES',
          token: githubConfig.token,
          owner,
          repo,
          branch,
        });
        const repoFiles = listRes?.ok && listRes.files ? listRes.files : [];
        const rootHtmlFiles = repoFiles.filter((f) => /^(?:public\/)?index\.html?$/i.test(f));
        const hasReactSrc = repoFiles.some((f) => /\.(tsx|jsx)$/i.test(f));
        const candidateFiles = Array.from(
          new Set(
            hasReactSrc
              ? [
                  ...repoFiles.filter((f) => /(?:^|\/)App\.(tsx|jsx)$/.test(f)),
                  ...repoFiles.filter((f) => /\.(tsx|jsx|css)$/i.test(f)),
                  ...rootHtmlFiles,
                ]
              : [
                  ...rootHtmlFiles,
                  ...repoFiles.filter((f) => /\.css$/i.test(f)),
                  ...(rootHtmlFiles.length === 0
                    ? repoFiles.filter((f) => /\.html?$/i.test(f))
                    : []),
                  'index.html',
                ],
          ),
        ).slice(0, 10);

        let targetBranch = branch;
        let createdBranch: string | null = null;
        const ensureTargetBranch = async (): Promise<string | null> => {
          if (publishMode !== 'pr') return branch;
          if (createdBranch) return createdBranch;
          const newBr = `lensp/ui-${Date.now().toString(36)}`;
          const brRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'GITHUB_CREATE_BRANCH',
            token: githubConfig.token,
            owner,
            repo,
            baseBranch: branch,
            newBranch: newBr,
          });
          if (!brRes?.ok) {
            showToast(brRes?.error || 'Could not create Safe PR branch');
            return null;
          }
          createdBranch = newBr;
          targetBranch = newBr;
          return newBr;
        };

        let totalApplied = 0;
        const modifiedFiles: string[] = [];
        const revertedFiles: { filePath: string; prevContent: string }[] = [];
        let primaryFallbackFile: { filePath: string; content: string; sha?: string } | null = null;

        // Layer 1: Deterministic 0-token patcher (.tsx/.jsx/.html/.css)
        for (const filePath of candidateFiles) {
          setSyncStageText(`Reading ${filePath}...`);
          const readRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'GITHUB_READ_FILE',
            token: githubConfig.token,
            owner,
            repo,
            branch: targetBranch,
            filePath,
          });
          if (!readRes?.ok || !readRes.content) continue;
          if (!primaryFallbackFile && /\.(tsx|jsx|html)$/i.test(filePath)) {
            primaryFallbackFile = { filePath, content: readRes.content, sha: readRes.sha };
          }

          let workingSource = readRes.content;
          let fileApplied = 0;

          for (const spec of queue) {
            let liveClasses: string[] = [];
            try {
              const domEl = document.querySelector(spec.element.selector);
              if (domEl) liveClasses = Array.from(domEl.classList);
            } catch {
              // Ignore invalid selector
            }
            const patched = patchSourceAuto(filePath, workingSource, {
              selector: spec.element.selector,
              tagName: spec.element.tagName,
              textSnippet: spec.element.textSnippet,
              existingClasses: liveClasses,
              changes: spec.changes.map((c) => ({
                property: c.property as SupportedCssProperty,
                cssBefore: c.cssBefore,
                cssAfter: c.cssAfter,
              })),
            });
            if (patched.appliedCount > 0) {
              workingSource = patched.updated;
              fileApplied += patched.appliedCount;
            }
          }

          // Also persist any active AI Live Preview CSS & HTML changes into HTML/CSS files
          if (activeAiPreviewsRef.current.length > 0 && /\.html?$/i.test(filePath)) {
            for (const aiPrev of activeAiPreviewsRef.current) {
              if (aiPrev.cssText) {
                const withCss = injectRawCssIntoHtmlOverrides(workingSource, aiPrev.cssText);
                if (withCss !== workingSource) {
                  workingSource = withCss;
                  fileApplied += 1;
                }
              }
              if (aiPrev.beforeInnerHTML && aiPrev.afterInnerHTML && aiPrev.beforeInnerHTML !== aiPrev.afterInnerHTML) {
                if (workingSource.includes(aiPrev.beforeInnerHTML)) {
                  workingSource = workingSource.replace(aiPrev.beforeInnerHTML, aiPrev.afterInnerHTML);
                  fileApplied += 1;
                }
              }
            }
          }

          if (fileApplied > 0 && workingSource !== readRes.content) {
            const br = await ensureTargetBranch();
            if (!br) return;
            setSyncStageText(`Committing ${filePath} to GitHub...`);
            const writeRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
              type: 'GITHUB_WRITE_FILE',
              token: githubConfig.token,
              owner,
              repo,
              branch: br,
              filePath,
              content: workingSource,
              sha: publishMode === 'pr' ? undefined : readRes.sha,
              message: `style(lensp): update ${filePath} (${fileApplied} UI edits)`,
            });
            if (writeRes?.ok) {
              totalApplied += fileApplied;
              modifiedFiles.push(filePath);
              revertedFiles.push({ filePath, prevContent: readRes.content });
            } else if (writeRes?.error) {
              showToast(writeRes.error);
              return;
            }
          }
        }

        // Layer 2: AI Smart Patch Fallback (when 0-token patcher cannot match complex dynamic components)
        if (totalApplied === 0 && primaryFallbackFile) {
          const activeConn = getActiveConnection(aiVault);
          if (activeConn) {
            showToast('0-token miss — running AI Smart Patch Fallback...');
            const specPrompt = buildAiMarkdownPrompt(queue);
            const aiRes = await chrome.runtime.sendMessage<AiCallRequest, AiCallResponse>({
              type: 'CALL_AI_PROVIDER',
              config: activeConn,
              systemPrompt:
                'You are LensP Smart Code Patcher. Apply ONLY the requested UI style changes to the provided file and return ONLY the complete updated file wrapped in a single fenced code block.',
              userPrompt: `File: ${primaryFallbackFile.filePath}\n\`\`\`\n${primaryFallbackFile.content}\n\`\`\`\n\nRequested UI Changes:\n${specPrompt}`,
            });
            if (aiRes?.ok && aiRes.text) {
              const blockMatch = aiRes.text.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/);
              const candidateCode = blockMatch?.[1]?.trim() ?? '';
              const looksComplete =
                candidateCode.length > Math.max(80, primaryFallbackFile.content.length * 0.4) &&
                candidateCode !== primaryFallbackFile.content.trim();
              if (looksComplete) {
                const br = await ensureTargetBranch();
                if (!br) return;
                const writeRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
                  type: 'GITHUB_WRITE_FILE',
                  token: githubConfig.token,
                  owner,
                  repo,
                  branch: br,
                  filePath: primaryFallbackFile.filePath,
                  content: candidateCode,
                  message: `style(lensp): AI smart patch ${primaryFallbackFile.filePath}`,
                });
                if (writeRes?.ok) {
                  totalApplied = queue.reduce((acc, item) => acc + item.changes.length, 0);
                  modifiedFiles.push(primaryFallbackFile.filePath);
                  revertedFiles.push({
                    filePath: primaryFallbackFile.filePath,
                    prevContent: primaryFallbackFile.content,
                  });
                }
              }
            }
          }
        }

        if (totalApplied === 0 || modifiedFiles.length === 0) {
          showToast(
            `No direct match in ${owner}/${repo} — connect an AI API Key for Smart Fallback or send in AI chat.`,
          );
          return;
        }

        if (publishMode === 'pr' && createdBranch) {
          const prRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'GITHUB_CREATE_PR',
            token: githubConfig.token,
            owner,
            repo,
            headBranch: createdBranch,
            baseBranch: branch,
            title: `style(lensp): ${totalApplied} UI updates on ${siteKey}`,
            body: `Published via **LensP**.\n\nModified files:\n${modifiedFiles.map((f) => `- \`${f}\``).join('\n')}`,
          });
        // Keep live visual preview intact on remote sites while Cloudflare/Vercel deploys!
          activeAiPreviewsRef.current = [];
          persistQueue(() => []);
          picker.refreshSelectedOverlay();
          if (prRes?.ok && prRes.prUrl) {
            window.open(prRes.prUrl, '_blank', 'noopener,noreferrer');
            showToast(`Opened Safe PR #${prRes.prNumber} on ${owner}/${repo}!`);
          } else {
            showToast(`Pushed ${totalApplied} edits to branch ${createdBranch}`);
          }
          return;
        }

        pushHistory({
          kind: 'github_sync',
          prevQueue: queue,
          prevChips: attachedChips,
          owner,
          repo,
          branch: targetBranch,
          files: revertedFiles,
          label: 'GitHub Live Publish',
        });

        // Trigger Deploy Hook immediately if user granted one, else verify GitHub Auto-Deploy after 5s
        let hookTriggered = false;
        if (activeGitHubBinding.deployHookUrl) {
          setSyncStageText('Triggering live deploy...');
          const hookRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'TRIGGER_DEPLOY_HOOK',
            hookUrl: activeGitHubBinding.deployHookUrl,
          });
          hookTriggered = Boolean(hookRes?.ok);
        }

        // Keep live visual preview intact while Cloudflare/Vercel builds & deploys!
        activeAiPreviewsRef.current = [];
        setDeployWarning(null);
        persistQueue(() => []);
        picker.refreshSelectedOverlay();
        showToast(
          hookTriggered
            ? `Committed & triggered live deploy for ${siteKey}! Visitors see updates in ~30s. (Ctrl+Z to revert)`
            : `Committed ${totalApplied} edits to ${owner}/${repo} (${branch}). Checking live auto-deploy...`,
        );

        if (!hookTriggered) {
          const checkToken = githubConfig.token;
          window.setTimeout(() => {
            void chrome.runtime
              .sendMessage<GitHubRequest, GitHubResponse>({
                type: 'GITHUB_CHECK_DEPLOY',
                token: checkToken,
                owner,
                repo,
                branch: targetBranch,
              })
              .then((dep) => {
                if (dep?.deployActive) {
                  setDeployWarning(null);
                  showToast(
                    `✓ Live deploy started (${dep.deployProvider || 'Auto-Deploy'})! Ready for all visitors in ~30s.`,
                  );
                } else {
                  setDeployWarning(
                    t('deployWarnBody', { repo: `${owner}/${repo}`, site: siteKey }),
                  );
                }
              })
              .catch(() => {
                // Ignore background check error
              });
          }, 5000);
        }
      } finally {
        setSyncingCode(false);
        setSyncStageText('');
      }
      return;
    }

    // Mode B: Local Code Bridge (writes directly to disk -> instant HMR!)
    if (!bridgeHealth.online) {
      showToast('Local Bridge is offline — start bridge/server.mjs or connect GitHub Live.');
      return;
    }

    setSyncingCode(true);
    try {
      // Discover candidate TSX/JSX/HTML/CSS files from Local Bridge
      const bridgeFiles = (bridgeHealth.files ?? []).filter((f) => /\.(tsx|jsx|html|css)$/i.test(f));
      const candidateFiles = Array.from(
        new Set([
          ...bridgeFiles.filter((f) => /^index\.html?$/i.test(f)),
          ...bridgeFiles.filter((f) => /(?:^|\/)App\.(tsx|jsx)$/.test(f)),
          ...bridgeFiles.filter((f) => !/(?:^|\/)(main)\.(tsx|jsx)$/.test(f)),
          'index.html',
          'src/App.tsx',
        ]),
      ).slice(0, 12);

      let totalApplied = 0;
      const modifiedFiles: string[] = [];

      for (const filePath of candidateFiles) {
        const readRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
          type: 'BRIDGE_READ_FILE',
          filePath,
        });
        if (!readRes?.ok || !readRes.content) continue;

        let workingSource = readRes.content;
        let fileApplied = 0;

        for (const spec of queue) {
          let liveClasses: string[] = [];
          try {
            const domEl = document.querySelector(spec.element.selector);
            if (domEl) liveClasses = Array.from(domEl.classList);
          } catch {
            // Ignore invalid selector
          }

          const patched = patchSourceAuto(filePath, workingSource, {
            selector: spec.element.selector,
            tagName: spec.element.tagName,
            textSnippet: spec.element.textSnippet,
            existingClasses: liveClasses,
            changes: spec.changes.map((c) => ({
              property: c.property as SupportedCssProperty,
              cssBefore: c.cssBefore,
              cssAfter: c.cssAfter,
            })),
          });
          if (patched.appliedCount > 0) {
            workingSource = patched.updated;
            fileApplied += patched.appliedCount;
          }
        }

        if (fileApplied > 0 && workingSource !== readRes.content) {
          const writeRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
            type: 'BRIDGE_WRITE_FILE',
            filePath,
            content: workingSource,
          });
          if (writeRes?.ok) {
            totalApplied += fileApplied;
            modifiedFiles.push(filePath);
          }
        }
      }

      if (totalApplied === 0 || modifiedFiles.length === 0) {
        const targetName = bridgeHealth.projectName || 'local workspace';
        showToast(`No direct match in "${targetName}" — try sending via AI chat.`);
        return;
      }

      const primaryFile = modifiedFiles.join(', ');
      pushHistory({
        kind: 'code_sync',
        prevQueue: queue,
        prevChips: attachedChips,
        filePath: primaryFile,
        label: 'Sync Code',
      });

      // Only clear inline preview on localhost HMR servers (remote/static sites don't auto-HMR, so keep the saved look!)
      if (/^localhost:\d+$/i.test(siteKey)) {
        previewEngine.resetAll();
      }
      persistQueue(() => []);
      picker.refreshSelectedOverlay();
      showToast(`Synced ${totalApplied} edits to ${primaryFile} (0 tokens · Ctrl+Z to undo)`);
    } finally {
      setSyncingCode(false);
    }
  }, [
    activeGitHubBinding,
    activeLiveCloudBinding,
    attachedChips,
    bridgeHealth.files,
    bridgeHealth.online,
    bridgeHealth.projectName,
    envMode,
    githubConfig.token,
    liveCloudConfig.workerUrl,
    persistQueue,
    picker,
    previewEngine,
    pushHistory,
    queue,
    showToast,
    siteKey,
    syncingCode,
    t,
  ]);

  const handleUndoLast = useCallback(async () => {
    if (undoInFlightRef.current) return;
    if (codeSyncRestoreTimerRef.current !== null) {
      window.clearTimeout(codeSyncRestoreTimerRef.current);
      codeSyncRestoreTimerRef.current = null;
    }
    const entry = undoStackRef.current.pop();
    if (!entry) return;

    if (entry.kind === 'live_cloud_sync') {
      undoInFlightRef.current = true;
      try {
        persistQueue(() => entry.prevQueue);
        setAttachedChips(entry.prevChips);
        const res = await chrome.runtime.sendMessage<LiveCloudRequest, LiveCloudResponse>({
          type: 'LIVE_CLOUD_REVERT',
          workerUrl: entry.workerUrl,
          siteId: entry.siteId,
          writeKey: entry.writeKey,
        });
        showToast(
          res?.ok
            ? t('toastLiveReverted')
            : 'Restored pre-publish UI state (Ctrl+Z)',
        );
      } finally {
        undoInFlightRef.current = false;
      }
      return;
    }

    if (entry.kind === 'github_sync') {
      undoInFlightRef.current = true;
      try {
        persistQueue(() => entry.prevQueue);
        setAttachedChips(entry.prevChips);
        let reverted = 0;
        for (const f of entry.files) {
          const res = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
            type: 'GITHUB_WRITE_FILE',
            token: githubConfig.token,
            owner: entry.owner,
            repo: entry.repo,
            branch: entry.branch,
            filePath: f.filePath,
            content: f.prevContent,
            message: `revert(lensp): undo ${f.filePath} via Ctrl+Z`,
          });
          if (res?.ok) reverted += 1;
        }
        showToast(
          reverted > 0
            ? `Reverted ${reverted} file(s) on ${entry.owner}/${entry.repo} (Ctrl+Z)`
            : 'Restored pre-publish UI state (Ctrl+Z)',
        );
      } finally {
        undoInFlightRef.current = false;
      }
      return;
    }

    if (entry.kind === 'code_sync') {
      undoInFlightRef.current = true;
      try {
        // Restore Queue & chips synchronously BEFORE awaiting BRIDGE_UNDO so rapid Ctrl+Z never races
        persistQueue(() => entry.prevQueue);
        setAttachedChips(entry.prevChips);

        const res = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
          type: 'BRIDGE_UNDO',
        });

        const restorePreview = () => {
          codeSyncRestoreTimerRef.current = null;
          previewEngine.resetAll();
          entry.prevQueue.forEach((spec) => {
            spec.changes.forEach((chg) => {
              previewEngine.apply(
                spec.element.selector,
                chg.property as SupportedCssProperty,
                chg.cssAfter,
                document,
              );
            });
          });
          picker.refreshSelectedOverlay();
        };

        restorePreview();
        // Re-apply once Vite HMR finishes hot-reloading the reverted file so Live Preview matches pre-sync state
        codeSyncRestoreTimerRef.current = window.setTimeout(restorePreview, 320);
        showToast(
          res?.ok
            ? `Reverted ${entry.label} (${entry.filePath}) · Press Ctrl+Z again to undo UI`
            : 'Restored UI edits before Sync (Ctrl+Z)',
        );
      } finally {
        undoInFlightRef.current = false;
      }
      return;
    }

    if (entry.kind === 'style') {
      redoStackRef.current.push({
        kind: 'style',
        selector: entry.selector,
        pageUrl: entry.pageUrl,
        identity: entry.identity,
        property: entry.property,
        previousChange: entry.previousChange,
        nextChange: entry.nextChange,
      });
      if (entry.previousChange) {
        previewEngine.apply(entry.selector, entry.property, entry.previousChange.cssAfter, document);
        picker.refreshSelectedOverlay();
        persistQueue((prev) =>
          prev.map((item) =>
            item.element.selector === entry.selector
              ? {
                  ...item,
                  changes: item.changes.map((c) =>
                    c.property === entry.property ? entry.previousChange! : c,
                  ),
                }
              : item,
          ),
        );
      } else {
        previewEngine.revert(entry.selector, entry.property, document);
        picker.refreshSelectedOverlay();
        persistQueue((prev) =>
          prev
            .map((item) =>
              item.element.selector === entry.selector
                ? { ...item, changes: item.changes.filter((c) => c.property !== entry.property) }
                : item,
            )
            .filter((item) => item.changes.length > 0),
        );
      }
      showToast(`Undid ${entry.property} (Ctrl+Z · Ctrl+Y to redo)`);
      return;
    }

    if (entry.kind === 'selection') {
      if (picker.undoSelection()) {
        showToast('Restored previous selection (Ctrl+Z)');
      }
      return;
    }

    if (entry.kind === 'chips') {
      redoStackRef.current.push({
        kind: 'chips',
        prevChips: entry.prevChips,
        nextChips: attachedChips,
        label: entry.label,
      });
      setAttachedChips(entry.prevChips);
      showToast(`Undid ${entry.label} (Ctrl+Z)`);
      return;
    }

    if (entry.kind === 'queue_snapshot') {
      redoStackRef.current.push({
        kind: 'queue_snapshot',
        prevQueue: entry.prevQueue,
        prevChips: entry.prevChips,
        nextQueue: queue,
        nextChips: attachedChips,
        label: entry.label,
      });
      previewEngine.resetAll();
      entry.prevQueue.forEach((spec) => {
        spec.changes.forEach((chg) => {
          previewEngine.apply(
            spec.element.selector,
            chg.property as SupportedCssProperty,
            chg.cssAfter,
            document,
          );
        });
      });
      picker.refreshSelectedOverlay();
      persistQueue(() => entry.prevQueue);
      setAttachedChips(entry.prevChips);
      showToast(`Undid ${entry.label} (Ctrl+Z)`);
      return;
    }

    if (entry.kind === 'brand_kit') {
      redoStackRef.current.push({
        kind: 'brand_kit',
        prevKit: entry.prevKit,
        nextKit: brandKit ? structuredClone(brandKit) : null,
        label: entry.label,
      });
      if (entry.syncedFiles && entry.syncedFiles.length > 0) {
        for (let i = 0; i < entry.syncedFiles.length; i += 1) {
          try {
            await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
              type: 'BRIDGE_UNDO',
            });
          } catch {
            // ignore bridge undo error
          }
        }
      }
      resetBrandKitLiveFromDocument(document);
      setBrandKit(entry.prevKit);
      if (entry.prevKit) {
        applyBrandKitLiveToDocument(entry.prevKit, document);
        mergeBrandKitIntoTokens(entry.prevKit);
        void saveBrandKit(siteKey, entry.prevKit);
      }
      showToast(`Undid ${entry.label} (Ctrl+Z)`);
      return;
    }

    if (entry.kind === 'ai_preview') {
      redoStackRef.current.push({
        kind: 'ai_preview',
        handle: entry.handle,
        prevQueue: entry.prevQueue,
        nextQueue: structuredClone(queue),
        label: entry.label,
      });
      entry.handle.revert();
      activeAiPreviewsRef.current = activeAiPreviewsRef.current.filter(
        (h) => h.id !== entry.handle.id,
      );
      persistQueue(() => entry.prevQueue);
      picker.refreshSelectedOverlay();
      showToast(`Undid ${entry.label} (Ctrl+Z)`);
    }
  }, [attachedChips, brandKit, githubConfig.token, mergeBrandKitIntoTokens, persistQueue, picker, previewEngine, queue, showToast, siteKey, t]);

  const handleRedoLast = useCallback(() => {
    if (undoInFlightRef.current) return;
    const entry = redoStackRef.current.pop();
    if (!entry) return;

    if (entry.kind === 'style') {
      undoStackRef.current.push({
        kind: 'style',
        selector: entry.selector,
        pageUrl: entry.pageUrl,
        identity: entry.identity,
        property: entry.property,
        previousChange: entry.previousChange,
        nextChange: entry.nextChange,
      });
      previewEngine.apply(entry.selector, entry.property, entry.nextChange.cssAfter, document);
      picker.refreshSelectedOverlay();
      persistQueue((prev) => {
        const idx = prev.findIndex((item) => item.element.selector === entry.selector);
        if (idx >= 0) {
          const copy = [...prev];
          const target = { ...copy[idx] };
          const propIdx = target.changes.findIndex((c) => c.property === entry.property);
          if (propIdx >= 0) {
            target.changes = target.changes.map((c, i) => (i === propIdx ? entry.nextChange : c));
          } else {
            target.changes = [...target.changes, entry.nextChange];
          }
          copy[idx] = target;
          return copy;
        }
        return [
          ...prev,
          {
            id: `spec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            pageUrl: entry.pageUrl,
            createdAt: new Date().toISOString(),
            status: 'draft',
            uxRationale: '',
            element: entry.identity,
            changes: [entry.nextChange],
          },
        ];
      });
      showToast(`Redid ${entry.property} (Ctrl+Y)`);
      return;
    }

    if (entry.kind === 'chips') {
      undoStackRef.current.push({
        kind: 'chips',
        prevChips: entry.prevChips,
        label: entry.label,
      });
      setAttachedChips(entry.nextChips);
      showToast(`Redid ${entry.label} (Ctrl+Y)`);
      return;
    }

    if (entry.kind === 'queue_snapshot') {
      undoStackRef.current.push({
        kind: 'queue_snapshot',
        prevQueue: entry.prevQueue,
        prevChips: entry.prevChips,
        label: entry.label,
      });
      previewEngine.resetAll();
      entry.nextQueue.forEach((spec) => {
        spec.changes.forEach((chg) => {
          previewEngine.apply(
            spec.element.selector,
            chg.property as SupportedCssProperty,
            chg.cssAfter,
            document,
          );
        });
      });
      picker.refreshSelectedOverlay();
      persistQueue(() => entry.nextQueue);
      setAttachedChips(entry.nextChips);
      showToast(`Redid ${entry.label} (Ctrl+Y)`);
      return;
    }

    if (entry.kind === 'ai_preview') {
      undoStackRef.current.push({
        kind: 'ai_preview',
        handle: entry.handle,
        prevQueue: entry.prevQueue,
        label: entry.label,
      });
      entry.handle.reapply();
      if (!activeAiPreviewsRef.current.some((h) => h.id === entry.handle.id)) {
        activeAiPreviewsRef.current.push(entry.handle);
      }
      persistQueue(() => entry.nextQueue);
      picker.refreshSelectedOverlay();
      showToast(`Redid ${entry.label} (Ctrl+Y)`);
      return;
    }

    if (entry.kind === 'brand_kit') {
      undoStackRef.current.push({
        kind: 'brand_kit',
        prevKit: entry.prevKit,
        label: entry.label,
      });
      resetBrandKitLiveFromDocument(document);
      setBrandKit(entry.nextKit);
      if (entry.nextKit) {
        applyBrandKitLiveToDocument(entry.nextKit, document);
        mergeBrandKitIntoTokens(entry.nextKit);
        void saveBrandKit(siteKey, entry.nextKit);
      }
      showToast(`Redid ${entry.label} (Ctrl+Y)`);
    }
  }, [mergeBrandKitIntoTokens, persistQueue, picker, previewEngine, showToast, siteKey]);

  // Global Ctrl+Z (Undo) and Ctrl+Shift+Z / Ctrl+Y (Redo) when LensP is open
  useEffect(() => {
    if (visibility !== 'open') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      const isUndo = key === 'z' && !e.shiftKey;
      const isRedo = (key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey);
      if (!isUndo && !isRedo) return;
      const activeEl = e.composedPath()[0];
      if (
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        (activeEl instanceof HTMLElement && activeEl.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (isRedo) {
        handleRedoLast();
      } else {
        void handleUndoLast();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleRedoLast, handleUndoLast, visibility]);

  const handleAttachChip = (chip: AttachedPromptChip) => {
    setAttachedChips((prev) => {
      pushHistory({ kind: 'chips', prevChips: prev, label: 'attach chip to Prompt' });
      return [...prev, chip];
    });
  };

  const buildWholeComponentChip = (): AttachedPromptChip | null => {
    const list = pickerSnapshot.selectedList;
    if (list.length > 1) {
      return {
        id: `comp_multi_${Date.now().toString(36)}`,
        label: `${list.length} components selected`,
        snippet: buildMultiComponentDragSnippet(list),
        kind: 'component',
      };
    }
    if (!pickerSnapshot.selected) return null;
    return {
      id: `comp_${Date.now().toString(36)}`,
      label: `Component: ${pickerSnapshot.selected.identity.friendlyLabel}`,
      snippet: buildComponentDragSnippet(pickerSnapshot.selected),
      kind: 'component',
    };
  };

  const handleAttachWholeComponent = () => {
    const chip = buildWholeComponentChip();
    if (chip) handleAttachChip(chip);
  };

  const handleUpdateRationale = (specId: string, rationale: string) => {
    persistQueue((prev) =>
      prev.map((item) => (item.id === specId ? { ...item, uxRationale: rationale } : item)),
    );
  };

  const handleToggleStatus = (specId: string, nextStatus: ChangeStatus) => {
    persistQueue((prev) =>
      prev.map((item) => (item.id === specId ? { ...item, status: nextStatus } : item)),
    );
  };

  const handleRevertItem = (specId: string, selector: string) => {
    pushHistory({
      kind: 'queue_snapshot',
      prevQueue: queue,
      prevChips: attachedChips,
      label: 'remove edit item',
    });
    previewEngine.revert(selector, undefined, document);
    picker.refreshSelectedOverlay();
    persistQueue((prev) => prev.filter((item) => item.id !== specId));
  };

  const handleRevertProperty = (
    specId: string,
    selector: string,
    property: SupportedCssProperty,
  ) => {
    pushHistory({
      kind: 'queue_snapshot',
      prevQueue: queue,
      prevChips: attachedChips,
      label: `undo ${property}`,
    });
    previewEngine.revert(selector, property, document);
    picker.refreshSelectedOverlay();
    persistQueue((prev) =>
      prev
        .map((item) =>
          item.id === specId
            ? { ...item, changes: item.changes.filter((c) => c.property !== property) }
            : item,
        )
        .filter((item) => item.changes.length > 0),
    );
  };

  const handleResetAll = () => {
    if (queue.length > 0 || attachedChips.length > 0) {
      pushHistory({
        kind: 'queue_snapshot',
        prevQueue: queue,
        prevChips: attachedChips,
        label: 'Reset All',
      });
    }
    previewEngine.resetAll();
    picker.refreshSelectedOverlay();
    persistQueue(() => []);
    setAttachedChips([]);
  };

  const buildFullPromptPayload = (): string => {
    const parts: string[] = [];
    if (promptText.trim()) {
      parts.push(`## Prompt\n${promptText.trim()}`);
    }
    if (attachedChips.length > 0) {
      parts.push(
        `## Attached References & Variants\n${attachedChips.map((c) => c.snippet).join('\n\n')}`,
      );
    }
    if (queue.length > 0) {
      parts.push(buildAiMarkdownPrompt(queue, window.location.href));
    }
    const brandContext = buildBrandKitPromptContext(brandKit);
    if (brandContext) {
      parts.push(brandContext);
    }
    return parts.join('\n\n---\n\n').trim();
  };

  const handlePreviewImageOnPage = useCallback(
    (imgSrc: string) => {
      const targetEl =
        (pickerSnapshot.selected?.identity.selector
          ? document.querySelector<HTMLElement>(pickerSnapshot.selected.identity.selector)
          : null) ??
        document.querySelector<HTMLElement>('section#hero, main section, main');

      if (!targetEl) {
        showToast('No suitable container found for image preview');
        return;
      }

      // Replace existing LensP preview image in this container if any
      targetEl.querySelector('[data-lensp-preview-img="true"]')?.remove();

      const wrapper = document.createElement('div');
      wrapper.setAttribute('data-lensp-preview-img', 'true');
      wrapper.style.cssText =
        'margin: 24px auto 0; max-width: 720px; border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.14); position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.45);';

      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = 'LensP AI Preview';
      img.style.cssText = 'display: block; width: 100%; height: auto;';

      const removeBtn = document.createElement('button');
      removeBtn.textContent = '✕ Remove preview image';
      removeBtn.style.cssText =
        'position: absolute; top: 10px; right: 10px; background: rgba(18,18,20,0.88); color: #f4f4f5; border: 1px solid rgba(255,255,255,0.18); border-radius: 8px; padding: 4px 10px; font-size: 11px; cursor: pointer;';
      removeBtn.onclick = () => wrapper.remove();

      wrapper.appendChild(img);
      wrapper.appendChild(removeBtn);
      targetEl.appendChild(wrapper);
      wrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Inserted preview image on the page!');
    },
    [pickerSnapshot.selected, showToast],
  );

  const handleSaveImageToLocalCode = useCallback(
    async (imgSrc: string) => {
      const saveRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
        type: 'BRIDGE_SAVE_IMAGE',
        dataUrl: imgSrc,
      });
      if (!saveRes?.ok || !saveRes.publicUrl) {
        showToast(saveRes?.error || 'Could not save image to local project');
        return;
      }

      // Insert the real saved image right into src/App.tsx Hero section if present so Vite hot-reloads permanently!
      const fileRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
        type: 'BRIDGE_READ_FILE',
        filePath: 'src/App.tsx',
      });
      if (fileRes?.ok && fileRes.content) {
        const imgJsx = `\n          {/* LensP AI Visual */}\n          <div className="mx-auto mt-10 max-w-4xl overflow-hidden rounded-2xl border border-white/[0.1] shadow-2xl">\n            <img src="${saveRes.publicUrl}" alt="LensP Visual" className="block w-full h-auto" />\n          </div>\n`;
        let nextCode = fileRes.content;
        const marker = '{/* Interactive-style Showcase Frame';
        if (nextCode.includes(marker)) {
          nextCode = nextCode.replace(marker, `${imgJsx}\n          ${marker}`);
        } else if (nextCode.includes('</section>')) {
          nextCode = nextCode.replace('</section>', `${imgJsx}        </section>`);
        }
        if (nextCode !== fileRes.content) {
          await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
            type: 'BRIDGE_WRITE_FILE',
            filePath: 'src/App.tsx',
            content: nextCode,
          });
          showToast(`Saved ${saveRes.publicUrl} & inserted into src/App.tsx!`);
          return;
        }
      }

      showToast(`Saved image at ${saveRes.publicUrl}`);
    },
    [showToast],
  );

  const applyAiBlocksLivePreview = useCallback(
    (blocks: AiCodeBlock[], explicitSelector?: string): boolean => {
      const cssBlocks = blocks
        .filter((b) => /^css$/i.test(b.lang))
        .map((b) => b.code);
      const htmlBlocks = blocks
        .filter((b) => /^html?$/i.test(b.lang))
        .map((b) => b.code);
      if (cssBlocks.length === 0 && htmlBlocks.length === 0) return false;

      const chipSelectorMatch = attachedChips
        .map((c) => c.snippet.match(/selector:\s*`?([^\n`,]+)`?/i)?.[1]?.trim())
        .find(Boolean);
      const targetSelector =
        explicitSelector || pickerSnapshot.selected?.identity.selector || chipSelectorMatch || '';

      const previewId = `aip_${Date.now().toString(36)}`;
      const handle = applyAiLivePreview({
        id: previewId,
        cssBlocks,
        htmlBlocks,
        targetSelector,
        doc: document,
      });
      if (!handle) return false;

      const prevQueue = structuredClone(queue);
      activeAiPreviewsRef.current.push(handle);
      pushHistory({
        kind: 'ai_preview',
        handle,
        prevQueue,
        label: 'AI Live Preview',
      });

      // Add to Pending Changes queue so user can click Publish Live to commit to GitHub
      const targetEl = targetSelector ? document.querySelector(targetSelector) : null;
      const identity: ElementIdentity = pickerSnapshot.selected?.identity ?? {
        friendlyLabel: targetEl ? buildFriendlyLabel(targetEl) : 'AI Style Update',
        tagName: targetEl ? targetEl.tagName.toLowerCase() : 'style',
        selector: targetSelector || 'body',
        textSnippet: targetEl ? extractTextSnippet(targetEl, 60) : 'AI Live Preview',
      };
      const summaryParts: string[] = [];
      if (htmlBlocks.length > 0) summaryParts.push('HTML');
      if (cssBlocks.length > 0) summaryParts.push('CSS');

      persistQueue((prev) => [
        ...prev,
        {
          id: `spec_${previewId}`,
          pageUrl: window.location.href,
          createdAt: new Date().toISOString(),
          status: 'ready',
          uxRationale: 'AI Chat Live Preview',
          element: identity,
          changes: [
            {
              property: 'aiPreview',
              tokenBefore: 'Original',
              tokenAfter: `AI ${summaryParts.join(' + ')}`,
              cssBefore: handle.beforeInnerHTML.slice(0, 80),
              cssAfter: `AI ${summaryParts.join(' + ')} applied`,
            },
          ],
        },
      ]);
      picker.refreshSelectedOverlay();
      showToast('Applied AI Live Preview on page! (Ctrl+Z to undo · Click Publish Live to save)');
      return true;
    },
    [pickerSnapshot.selected, attachedChips, persistQueue, picker, pushHistory, queue, showToast],
  );

  const handlePreviewCodeBlock = useCallback(
    (code: string, lang: string) => {
      applyAiBlocksLivePreview([{ lang, code }]);
    },
    [applyAiBlocksLivePreview],
  );

  const handleApplyCodeBlockToLocal = useCallback(
    async (code: string, lang: string) => {
      const targetFile = lang.toLowerCase() === 'css' ? 'src/index.css' : 'src/App.tsx';
      const res = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
        type: 'BRIDGE_WRITE_FILE',
        filePath: targetFile,
        content: code,
      });
      if (res?.ok) {
        showToast(res.summary || `Updated ${targetFile}`);
      } else {
        showToast(res?.error || `Error writing ${targetFile}`);
      }
    },
    [showToast],
  );

  const handleUndoLocalCode = useCallback(async () => {
    const res = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
      type: 'BRIDGE_UNDO',
    });
    showToast(res?.ok ? res.summary || 'Reverted code file' : res?.error || 'No file to revert');
  }, [showToast]);

  useEffect(() => {
    if (!aiLoading) {
      setAiElapsedSec(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      setAiElapsedSec(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [aiLoading]);

  const handleStopWaiting = useCallback(() => {
    cancelPollRef.current = true;
    setAiLoading(false);
    setAiError('Stopped waiting. Click "Sync reply" once AI finishes.');
  }, []);

  const handleSyncLatestWebReply = useCallback(async () => {
    const target = getWebAiTarget(aiVault.activeWebTarget);
    const { registry: latestReg, project: currentProj } =
      await ensureProjectForCurrentSite(registry);
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await chrome.runtime.sendMessage<
        ReadLatestWebAiReplyRequest,
        PollWebAiStatusResponse
      >({
        type: 'READ_LATEST_WEB_AI_REPLY',
        siteKey: currentProj.id,
        targetId: target.id,
      });
      if (
        res?.ok &&
        (res.replyText?.trim() ||
          (res.replyImages && res.replyImages.length > 0) ||
          (res.replyCodeBlocks && res.replyCodeBlocks.length > 0))
      ) {
        const extractedBlocks = (res.replyCodeBlocks ?? []).map((b) => ({
          ...b,
          appliedFile: undefined as string | undefined,
        }));
        const isLocalActive = envMode === 'local' && bridgeHealth.online;
        if (isLocalActive && extractedBlocks.length > 0) {
          const primaryBlock = extractedBlocks[0];
          const isCss = primaryBlock.lang.toLowerCase() === 'css';
          const targetFile = isCss ? 'src/index.css' : 'src/App.tsx';
          let codeToWrite = primaryBlock.code;
          const isSafeToWrite = isCss ? codeToWrite.length > 20 : isCompleteAppTsx(codeToWrite);
          if (isSafeToWrite) {
            if (!isCss && !/export\s+(function|const)\s+App\b/.test(codeToWrite)) {
              if (/function\s+App\s*\(/.test(codeToWrite)) {
                codeToWrite = codeToWrite.replace(/function\s+App\s*\(/, 'export function App(');
              } else if (/const\s+App\s*=/.test(codeToWrite)) {
                codeToWrite = codeToWrite.replace(/const\s+App\s*=/, 'export const App =');
              }
            }
            const writeRes = await chrome.runtime.sendMessage<
              LocalBridgeRequest,
              LocalBridgeResponse
            >({
              type: 'BRIDGE_WRITE_FILE',
              filePath: targetFile,
              content: codeToWrite,
            });
            if (writeRes?.ok) {
              primaryBlock.appliedFile = targetFile;
              persistQueue(() => []);
              showToast(`Synced & updated ${targetFile}!`);
            }
          }
        }
        const now = new Date().toISOString();
        const updatedProj: LensPProject = {
          ...currentProj,
          messages: [
            ...currentProj.messages,
            {
              id: `a_${Date.now().toString(36)}`,
              role: 'assistant',
              content: res.replyText?.trim() || 'Synced reply from AI tab.',
              images: res.replyImages,
              codeBlocks: extractedBlocks.length > 0 ? extractedBlocks : undefined,
              model: resolveActiveModelOption(aiVault).label || target.name,
              createdAt: now,
            },
          ],
          updatedAt: now,
        };
        await commitRegistry({
          ...latestReg,
          projects: { ...latestReg.projects, [updatedProj.id]: updatedProj },
        });
      } else {
        setAiError(`${target.name} tab is still thinking or has no new reply yet.`);
      }
    } catch {
      setAiError(`Could not read from ${target.name} tab.`);
    } finally {
      setAiLoading(false);
    }
  }, [aiVault, bridgeHealth.online, commitRegistry, ensureProjectForCurrentSite, envMode, registry, showToast]);

  const handleCopyFullPrompt = async () => {
    const output = buildFullPromptPayload();
    if (!output) return;
    await navigator.clipboard.writeText(output);
  };

  const handleSelectProject = async (projectId: string | null) => {
    const nextBindings = { ...registry.siteBindings };
    if (!projectId) {
      delete nextBindings[siteKey];
      await commitRegistry({ ...registry, siteBindings: nextBindings }, 'Switched to No Project');
      return;
    }
    const chosen = registry.projects[projectId];
    if (!chosen) return;
    nextBindings[siteKey] = projectId;
    await commitRegistry(
      { ...registry, siteBindings: nextBindings },
      `Continuing project "${chosen.name}"`,
    );
  };

  const handleCreateProject = async (name: string) => {
    const created = createProjectForSite(window.location.href, name);
    await commitRegistry(
      {
        ...registry,
        projects: { ...registry.projects, [created.id]: created },
        siteBindings: { ...registry.siteBindings, [siteKey]: created.id },
      },
      `Created project "${created.name}"`,
    );
  };

  const handleUpdateProject = async (patch: Partial<LensPProject>, toast?: string) => {
    if (!activeProject) return;
    const updated: LensPProject = {
      ...activeProject,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await commitRegistry(
      {
        ...registry,
        projects: { ...registry.projects, [updated.id]: updated },
      },
      toast,
    );
  };

  const handleClearProjectChat = async () => {
    if (!activeProject) return;
    await handleUpdateProject({ messages: [] }, 'Started new conversation');
  };

  const handleSaveAiVault = async (vault: AiVaultState, toast?: string) => {
    setAiVault(vault);
    await saveAiVault(vault);
    if (toast) showToast(toast);
  };

  const handleSendToAi = async () => {
    if (isSiteDisabled) return;
    const payload = buildFullPromptPayload();
    if (!payload) return;

    // Auto-create project named after the website if still in "No Project"
    const { registry: latestRegistry, project: currentProj } =
      await ensureProjectForCurrentSite(registry);

    // Mode 1: Web Account — reuses the SAME tab for this project
    if (aiVault.activeMode === 'web') {
      const target = getWebAiTarget(aiVault.activeWebTarget);
      const webToProviderId: Record<string, AiVaultState['activeProvider']> = {
        gemini: 'gemini',
        chatgpt: 'openai',
        claude: 'claude',
        deepseek: 'deepseek',
        grok: 'grok',
        qwen: 'qwen',
      };
      const trackedProviderId = webToProviderId[target.id] ?? 'openai';
      const nowMs = Date.now();
      const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
      const prevUsage = aiVault.usageByProvider?.[trackedProviderId];
      const nextTimestamps = [
        ...(prevUsage?.requestTimestamps ?? []).filter((ts) => ts >= sevenDaysAgo),
        nowMs,
      ];
      const connectedWeb = new Set(aiVault.connectedWebTargets ?? []);
      connectedWeb.add(target.id);
      const nextVault: AiVaultState = {
        ...aiVault,
        connectedWebTargets: Array.from(connectedWeb),
        usageByProvider: {
          ...(aiVault.usageByProvider ?? {}),
          [trackedProviderId]: {
            requestsInSession: (prevUsage?.requestsInSession ?? 0) + 1,
            requestTimestamps: nextTimestamps,
            remainingPct: prevUsage?.remainingPct,
            updatedAt: new Date(nowMs).toISOString(),
          },
        },
      };
      setAiVault(nextVault);
      void saveAiVault(nextVault);

      // Auto-open the Left Chat Drawer and show user's message immediately
      setShowChatDrawer(true);
      setAiLoading(true);
      setAiError(null);
      const userBubbleText = promptText.trim() || payload;
      const sentAt = new Date(nowMs).toISOString();
      const projWithUserMsg: LensPProject = {
        ...currentProj,
        messages: [
          ...currentProj.messages,
          {
            id: `u_${nowMs.toString(36)}`,
            role: 'user',
            content: userBubbleText,
            createdAt: sentAt,
          },
        ],
        updatedAt: sentAt,
      };
      const regWithUserMsg: ProjectRegistry = {
        ...latestRegistry,
        projects: { ...latestRegistry.projects, [projWithUserMsg.id]: projWithUserMsg },
      };
      setPromptText('');
      setAttachedChips([]);
      await commitRegistry(regWithUserMsg);

      try {
        await navigator.clipboard.writeText(payload);
      } catch {
        // Ignore clipboard errors
      }

      // If Local Code mode is active, attach the full src/App.tsx context (up to 40k chars — never cut mid-file!)
      let finalPayload = payload;
      const isLocalActive = envMode === 'local' && bridgeHealth.online;
      if (isLocalActive) {
        try {
          const fileRes = await chrome.runtime.sendMessage<LocalBridgeRequest, LocalBridgeResponse>({
            type: 'BRIDGE_READ_FILE',
            filePath: 'src/App.tsx',
          });
          if (fileRes?.ok && fileRes.content) {
            finalPayload = `${payload}\n\n---\nFile hiện tại \`src/App.tsx\` (trả lời ngắn gọn 1–2 câu và trả về TOÀN BỘ file \`src/App.tsx\` hoàn chỉnh trong 1 khối \`\`\`tsx ... \`\`\` giữ nguyên \`export function App\` để LensP tự cập nhật ngay):\n\`\`\`tsx\n${fileRes.content.slice(0, 40000)}\n\`\`\``;
          }
        } catch {
          // Proceed with standard payload
        }
      }

      // 1. Send prompt non-blocking in background tab (returns immediately, ZERO timeout!)
      const launchUrl = target.baseUrl;
      cancelPollRef.current = false;
      try {
        const sendRes = await chrome.runtime.sendMessage<
          OpenOrFocusWebAiRequest,
          OpenOrFocusWebAiResponse
        >({
          type: 'OPEN_OR_FOCUS_WEB_AI',
          siteKey: currentProj.id,
          targetId: target.id,
          launchUrl,
          linkedWebChatUrl: currentProj.linkedWebChatUrl,
          promptText: finalPayload,
          autoSubmit: true,
          background: true,
        });

        if (!sendRes?.ok || !sendRes.autoSent) {
          setAiError(
            `Could not auto-send to ${target.name} (you may not be signed in). Prompt copied — open tab to sign in and paste.`,
          );
          setAiLoading(false);
          return;
        }

        const initialCount = sendRes.initialResponseCount ?? 0;
        const prevLastText = sendRes.prevLastText ?? '';

        // 2. Unlimited non-blocking heartbeat polling (waits as long as AI needs — until done or user clicks Stop!)
        let lastSeenText = '';
        let lastSeenImgCount = 0;
        let lastSeenCodeLen = 0;
        let stableTicks = 0;

        while (!cancelPollRef.current) {
          await new Promise((r) => setTimeout(r, 2000));
          if (cancelPollRef.current) return;

          const pollRes = await chrome.runtime.sendMessage<
            ReadLatestWebAiReplyRequest,
            PollWebAiStatusResponse
          >({
            type: 'READ_LATEST_WEB_AI_REPLY',
            siteKey: currentProj.id,
            targetId: target.id,
          });

          if (!pollRes?.ok) continue;

          const candidateText = pollRes.replyText?.trim() ?? '';
          const candidateImages = pollRes.replyImages ?? [];
          const candidateCodeBlocks = pollRes.replyCodeBlocks ?? [];
          const totalCodeLen = candidateCodeBlocks.reduce((acc, b) => acc + b.code.length, 0);
          const hasNewNode = (pollRes.responseCount ?? 0) > initialCount;

          const hasNewContent =
            (hasNewNode &&
              (candidateText.length > 0 || candidateImages.length > 0 || totalCodeLen > 0)) ||
            (candidateText.length > 10 &&
              prevLastText.length > 0 &&
              !prevLastText.startsWith(candidateText.slice(0, 80)));

          if (!hasNewContent) continue;

          const unchanged =
            candidateText === lastSeenText &&
            candidateImages.length === lastSeenImgCount &&
            totalCodeLen === lastSeenCodeLen;

          if (unchanged && !pollRes.streaming) {
            stableTicks += 1;
          } else {
            lastSeenText = candidateText;
            lastSeenImgCount = candidateImages.length;
            lastSeenCodeLen = totalCodeLen;
            stableTicks = 0;
          }

          const waitingForImg =
            /hình ảnh|image|ảnh của bạn/i.test(candidateText) && candidateImages.length === 0;
          const neededStableTicks = waitingForImg ? 6 : 2;

          if (stableTicks >= neededStableTicks) {
            const replyAt = new Date().toISOString();
            const modelName = resolveActiveModelOption(aiVault).label || target.name;
            const extractedBlocks = candidateCodeBlocks.map((b) => ({
              ...b,
              appliedFile: undefined as string | undefined,
            }));

            // AUTO-APPLY to local file ONLY when code block is a valid complete file (prevents white-screen crashes!)
            if (isLocalActive && extractedBlocks.length > 0) {
              const primaryBlock = extractedBlocks[0];
              const isCss = primaryBlock.lang.toLowerCase() === 'css';
              const targetFile = isCss ? 'src/index.css' : 'src/App.tsx';
              let codeToWrite = primaryBlock.code;
              const isSafeToWrite = isCss ? codeToWrite.length > 20 : isCompleteAppTsx(codeToWrite);

              if (isSafeToWrite) {
                if (!isCss && !/export\s+(function|const)\s+App\b/.test(codeToWrite)) {
                  if (/function\s+App\s*\(/.test(codeToWrite)) {
                    codeToWrite = codeToWrite.replace(/function\s+App\s*\(/, 'export function App(');
                  } else if (/const\s+App\s*=/.test(codeToWrite)) {
                    codeToWrite = codeToWrite.replace(/const\s+App\s*=/, 'export const App =');
                  }
                }
                const writeRes = await chrome.runtime.sendMessage<
                  LocalBridgeRequest,
                  LocalBridgeResponse
                >({
                  type: 'BRIDGE_WRITE_FILE',
                  filePath: targetFile,
                  content: codeToWrite,
                });
                if (writeRes?.ok) {
                  primaryBlock.appliedFile = targetFile;
                  persistQueue(() => []);
                  showToast(`Auto-updated UI (${targetFile})!`);
                }
              } else {
                showToast('AI returned a partial snippet — kept original file to avoid breaking the page.');
              }
            } else if (!isLocalActive && extractedBlocks.length > 0) {
              // Auto Live Preview HTML/CSS blocks directly onto the live page DOM (Ctrl+Z reversible!)
              applyAiBlocksLivePreview(extractedBlocks);
            }

            const finalTabUrl = pollRes.tabUrl || sendRes.tabUrl;
            const isSpecificThreadUrl =
              finalTabUrl &&
              finalTabUrl !== target.baseUrl &&
              (finalTabUrl.includes('/app/') ||
                finalTabUrl.includes('/c/') ||
                finalTabUrl.includes('/chat/'));

            const projWithReply: LensPProject = {
              ...projWithUserMsg,
              linkedWebChatUrl: isSpecificThreadUrl
                ? finalTabUrl
                : projWithUserMsg.linkedWebChatUrl,
              messages: [
                ...projWithUserMsg.messages,
                {
                  id: `a_${Date.now().toString(36)}`,
                  role: 'assistant',
                  content:
                    candidateText ||
                    (candidateImages.length > 0
                      ? 'Generated visual preview.'
                      : 'Updated UI.'),
                  images: candidateImages.length > 0 ? candidateImages : undefined,
                  codeBlocks: extractedBlocks.length > 0 ? extractedBlocks : undefined,
                  model: modelName,
                  createdAt: replyAt,
                },
              ],
              updatedAt: replyAt,
            };
            await commitRegistry({
              ...regWithUserMsg,
              projects: { ...regWithUserMsg.projects, [projWithReply.id]: projWithReply },
            });
            setAiLoading(false);
            return;
          }
        }
      } catch {
        if (!cancelPollRef.current) {
          setAiError(`Could not connect to ${target.name} tab. Use Sync or Open tab below.`);
        }
      } finally {
        setAiLoading(false);
      }
      return;
    }

    // Mode 2: API Key — if Local Code Bridge is active, patch real file directly & hot-reload!
    const activeConn = getActiveConnection(aiVault);
    if (!activeConn) return;

    setShowChatDrawer(true);
    setAiLoading(true);
    setAiError(null);

    if (envMode === 'local' && bridgeHealth.online) {
      try {
        const bridgeRes = await chrome.runtime.sendMessage<
          LocalBridgeRequest,
          LocalBridgeResponse
        >({
          type: 'BRIDGE_APPLY_PROMPT',
          prompt: payload,
          aiConfig: activeConn,
          targetFile: 'src/App.tsx',
        });
        if (bridgeRes?.ok) {
          const now = new Date().toISOString();
          const updatedProject: LensPProject = {
            ...currentProj,
            messages: [
              ...currentProj.messages,
              {
                id: `u_${Date.now().toString(36)}`,
                role: 'user',
                content: promptText.trim() || payload,
                createdAt: now,
              },
              {
                id: `a_${Date.now().toString(36)}`,
                role: 'assistant',
                content:
                  bridgeRes.summary ||
                  `Updated \`${bridgeRes.modifiedFiles?.join(', ') || 'src/App.tsx'}\` directly — page is refreshing!`,
                model: `${resolveActiveModelOption(aiVault).label} · Local Code`,
                createdAt: now,
              },
            ],
            updatedAt: now,
          };
          await commitRegistry({
            ...latestRegistry,
            projects: { ...latestRegistry.projects, [updatedProject.id]: updatedProject },
          });
          setPromptText('');
          showToast('Updated source code — refreshing page!');
          setAiLoading(false);
          return;
        }
        setAiError(bridgeRes?.error || 'Local Bridge could not apply changes.');
      } catch {
        setAiError('Could not connect to Local Bridge.');
      } finally {
        setAiLoading(false);
      }
      return;
    }

    const historyForApi = currentProj.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await chrome.runtime.sendMessage<AiCallRequest, AiCallResponse>({
        type: 'CALL_AI_PROVIDER',
        config: activeConn,
        systemPrompt:
          `You are a senior full-stack & design systems engineer assisting a user on project "${currentProj.name}" (${currentProj.siteUrl}) via LensP. Answer UI, design system, frontend, and backend/API/database requests concisely with production-ready code grounded in the provided selectors, tokens, and component references.`,
        userPrompt: payload,
        history: historyForApi,
      });
      if (res?.ok) {
        const nowMs = Date.now();
        const now = new Date(nowMs).toISOString();
        const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
        const prevUsage = aiVault.usageByProvider?.[activeConn.provider];
        const nextTimestamps = [
          ...(prevUsage?.requestTimestamps ?? []).filter((ts) => ts >= sevenDaysAgo),
          nowMs,
        ];
        const nextVault: AiVaultState = {
          ...aiVault,
          usageByProvider: {
            ...(aiVault.usageByProvider ?? {}),
            [activeConn.provider]: {
              requestsInSession: (prevUsage?.requestsInSession ?? 0) + 1,
              requestTimestamps: nextTimestamps,
              remainingPct: res.remainingPct ?? prevUsage?.remainingPct,
              updatedAt: now,
            },
          },
        };
        setAiVault(nextVault);
        await saveAiVault(nextVault);

        const apiBlocks = extractCodeBlocksFromMarkdown(res.text || '');
        if (envMode !== 'local' && apiBlocks.length > 0) {
          applyAiBlocksLivePreview(apiBlocks);
        }

        const updatedProject: LensPProject = {
          ...currentProj,
          messages: [
            ...currentProj.messages,
            {
              id: `u_${Date.now().toString(36)}`,
              role: 'user',
              content: promptText.trim() || payload,
              createdAt: now,
            },
            {
              id: `a_${Date.now().toString(36)}`,
              role: 'assistant',
              content: res.text,
              model: res.model,
              createdAt: now,
            },
          ],
          updatedAt: now,
        };
        await commitRegistry({
          ...latestRegistry,
          projects: { ...latestRegistry.projects, [updatedProject.id]: updatedProject },
        });
        setPromptText('');
      } else {
        setAiError(res?.error || 'No response from AI.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Error calling AI via Extension background.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyJson = async () => {
    if (queue.length === 0) return;
    await navigator.clipboard.writeText(buildJsonExport(queue));
  };

  if (visibility === 'hidden') {
    return null;
  }

  // Minimized Capsule
  if (visibility === 'minimized') {
    return (
      <div className="pointer-events-auto fixed right-5 bottom-5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onVisibilityChange('open')}
          className="lp-glass-pill flex items-center gap-2 py-1.5 pr-3.5 pl-2 text-xs font-medium text-[#f4f4f5] transition hover:border-white/25"
          title={t('reopenTooltip')}
        >
          <img
            src={lenspLogoUrl}
            alt="LensP"
            className="h-5 w-5 rounded-full object-cover"
          />
          <span>LensP</span>
          {queue.length > 0 && (
            <span className="rounded-full bg-[#3b82f6] px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {queue.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleHideCompletely}
          aria-label={t('closeTooltip')}
          data-lensp-action="close-lensp"
          title={t('closeTooltip')}
          className="lp-glass-pill flex h-8 w-8 items-center justify-center text-[#a1a1aa] transition hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const selected = pickerSnapshot.selected;

  return (
    <div className="fixed inset-0 pointer-events-none">
      {/* 1. Unified Floating Right Carbon Panel */}
      <aside className="pointer-events-auto fixed top-4 right-4 flex max-h-[calc(100vh-32px)] w-[min(336px,calc(100vw-2rem))] flex-col overflow-hidden lp-glass-card">
        {/* Flat Minimal Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src={lenspLogoUrl}
              alt="LensP"
              title="LensP"
              className="h-6 w-6 shrink-0 rounded-md object-cover"
            />
            <RoleToggle role={role} onChange={setRole} />
          </div>

          <div className="flex items-center gap-1">
            {/* Canva-style Brand Kit / Bộ Giao Diện Toggle */}
            <button
              type="button"
              onClick={() => {
                setShowLanguageMenu(false);
                setShowBrandKit((prev) => !prev);
              }}
              aria-label={t('openBrandKit')}
              aria-pressed={showBrandKit}
              data-lensp-action="toggle-brand-kit"
              title={t('brandKitTooltip')}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                showBrandKit
                  ? 'bg-[#3b82f6] text-white'
                  : brandKit
                    ? 'text-[#60a5fa] hover:bg-white/[0.08] hover:text-white'
                    : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
            </button>

            {/* Unified Pick + Marquee Icon-Only Toggle */}
            <button
              type="button"
              disabled={isSiteDisabled}
              onClick={() => {
                setShowLanguageMenu(false);
                handleTogglePointerMode();
              }}
              aria-label={pickerSnapshot.enabled ? t('pickUiOn') : t('pickUiOff')}
              aria-pressed={pickerSnapshot.enabled}
              data-lensp-action="toggle-picker"
              title={
                isSiteDisabled
                  ? t('siteDisabledTooltip')
                  : pickerSnapshot.enabled
                    ? t('pickUiTooltipOn')
                    : t('pickUiTooltipOff')
              }
              className={`flex h-7 w-7 items-center justify-center rounded-md transition disabled:cursor-not-allowed disabled:opacity-35 ${
                pickerSnapshot.enabled && !isSiteDisabled
                  ? 'bg-[#3b82f6] text-white'
                  : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Pointer className="h-3.5 w-3.5" />
            </button>

            {/* Language Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLanguageMenu((prev) => !prev)}
                aria-label={t('languageLabel')}
                aria-expanded={showLanguageMenu}
                data-lensp-action="toggle-language-menu"
                title={`${t('languageLabel')} (${locale.toUpperCase()})`}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                  showLanguageMenu
                    ? 'bg-[#3b82f6] text-white'
                    : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
              </button>

              {showLanguageMenu && (
                <div
                  role="menu"
                  data-lensp-panel="language-menu"
                  className="absolute top-8 right-0 z-50 w-40 rounded-lg border border-white/12 bg-[#161619] p-1 shadow-2xl"
                >
                  {SUPPORTED_LOCALES.map((item) => {
                    const active = item.code === locale;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        data-lensp-action={`select-locale-${item.code}`}
                        onClick={() => {
                          setLocale(item.code);
                          setShowLanguageMenu(false);
                          showToast(translate(item.code, 'toastLanguageChanged', { lang: item.nativeName }));
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] font-medium transition ${
                          active
                            ? 'bg-[#3b82f6]/20 text-[#93c5fd]'
                            : 'text-[#d4d4d8] hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-5 font-mono text-[10px] text-[#71717a]">
                            {item.shortLabel}
                          </span>
                          <span>{item.nativeName}</span>
                        </span>
                        {active && <Check className="h-3 w-3 text-[#60a5fa]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleMinimize}
              aria-label={t('minimizeTooltip')}
              data-lensp-action="minimize-lensp"
              title={t('minimizeTooltip')}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717a] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleHideCompletely}
              aria-label={t('closeTooltip')}
              data-lensp-action="close-lensp"
              title={t('closeTooltip')}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717a] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {showBrandKit ? (
            <BrandKitDrawer
              siteKey={siteKey}
              kit={brandKit}
              isDirty={brandKitDirty}
              role={role}
              isSiteDisabled={isSiteDisabled}
              canSyncToCode={activeSyncMode !== 'none'}
              syncing={syncingBrandKit}
              scanning={scanningBrandKit}
              onBack={() => setShowBrandKit(false)}
              onResetLive={() => {
                void (async () => {
                  resetBrandKitLiveFromDocument(document);
                  const fresh = await scanWholeSiteBrandKit(siteKey, document);
                  setBrandKit(fresh);
                  setBrandKitDirty(false);
                  mergeBrandKitIntoTokens(fresh);
                  await saveBrandKit(siteKey, fresh);
                  showToast(t('toastBrandReset'));
                })();
              }}
              onScanWholeSite={() => void handleScanWholeSiteBrandKit()}
              onChangeKit={(next) => handleChangeBrandKit(next, true)}
              onSaveAndSyncAll={(kit) => {
                if (activeSyncMode !== 'none') {
                  setPendingConfirm({ kind: 'brand_kit', kit });
                } else {
                  void handleSaveAndSyncBrandKit(kit);
                }
              }}
            />
          ) : selected ? (
            <>
              {/* Compact Component Header (Back button + Pointer-draggable straight into bottom Prompt!) */}
              <div className="border-b border-white/[0.08] px-3 py-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLayers(false);
                      picker.clearSelection();
                    }}
                    aria-label={t('backToList')}
                    data-lensp-action="back-from-selection"
                    title={t('backToListTooltip')}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>

                  <div
                    onPointerDown={(e) => {
                      const chip = buildWholeComponentChip();
                      if (chip) handleStartPointerDrag(chip, e);
                    }}
                    className="flex min-w-0 flex-1 cursor-grab items-center gap-1.5 rounded-md py-0.5 hover:bg-white/[0.04] active:cursor-grabbing"
                    title="Hold and drag into the Prompt bar below"
                  >
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#71717a]" />
                    <span className="truncate text-xs font-medium text-[#f4f4f5]">
                      {pickerSnapshot.selectedList.length > 1
                        ? t('selectedMultiple', { n: pickerSnapshot.selectedList.length })
                        : selected.identity.friendlyLabel}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    {selected.breadcrumbs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowLayers((prev) => !prev)}
                        aria-label="Toggle Layers tree"
                        aria-pressed={showLayers}
                        data-lensp-action="toggle-layers"
                        title="View & select Layers"
                        className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                          showLayers
                            ? 'bg-[#3b82f6]/20 text-[#60a5fa]'
                            : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <Layers className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAttachWholeComponent}
                      aria-label="Attach selected component to Prompt"
                      data-lensp-action="attach-component-chip"
                      title={
                        pickerSnapshot.selectedList.length > 1
                          ? 'Attach all selected components to Prompt'
                          : 'Attach this component to Prompt to clone or iterate'
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Multi-Component Switcher Pills (when Marquee selects 2+ components) */}
                {pickerSnapshot.selectedList.length > 1 && (
                  <div className="lp-scroll mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
                    {pickerSnapshot.selectedList.map((item, idx) => {
                      const isActive = idx === pickerSnapshot.activeSelectedIndex;
                      return (
                        <button
                          key={`${item.identity.selector}-${idx}`}
                          type="button"
                          onClick={() => picker.setActiveSelectedIndex(idx)}
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                            isActive
                              ? 'bg-[#3b82f6] text-white'
                              : 'bg-[#222226] text-[#a1a1aa] hover:bg-[#2a2a2f] hover:text-white'
                          }`}
                        >
                          {idx + 1}. {item.identity.friendlyLabel}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Illustrator-style Expandable Layer Hierarchy Strip (Ancestors + Direct Children) */}
                {showLayers && selected.breadcrumbs.length > 0 && (
                  <div className="mt-2 rounded-lg border border-white/[0.08] bg-[#18181b] p-1.5">
                    <div className="mb-1 px-1 text-[10px] font-medium text-[#71717a]">Layers</div>
                    <div className="flex flex-col gap-0.5">
                      {selected.breadcrumbs.map((crumb, idx) => {
                        const isCurrent = crumb.depthFromTarget === 0;
                        return (
                          <button
                            key={`${crumb.depthFromTarget}-${crumb.displayLabel}`}
                            type="button"
                            onClick={() => picker.selectAncestor(crumb.depthFromTarget)}
                            style={{ paddingLeft: `${8 + idx * 10}px` }}
                            className={`flex items-center gap-1.5 rounded-md py-1 pr-2 text-left font-mono text-[11px] transition ${
                              isCurrent
                                ? 'bg-[#3b82f6]/18 font-semibold text-[#93c5fd]'
                                : 'text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white'
                            }`}
                          >
                            {idx > 0 && (
                              <CornerDownRight className="h-2.5 w-2.5 shrink-0 text-[#52525b]" />
                            )}
                            <span className="truncate">{crumb.displayLabel}</span>
                          </button>
                        );
                      })}
                      {picker.getActiveElementChildren().map((child, cIdx) => (
                        <button
                          key={`child-${cIdx}-${child.label}`}
                          type="button"
                          onClick={() => picker.selectDirectChild(cIdx)}
                          style={{ paddingLeft: `${8 + selected.breadcrumbs.length * 10}px` }}
                          className="flex items-center gap-1.5 rounded-md py-1 pr-2 text-left font-mono text-[11px] text-[#71717a] transition hover:bg-white/[0.06] hover:text-[#e4e4e7]"
                          title="Select child layer"
                        >
                          <CornerDownRight className="h-2.5 w-2.5 shrink-0 text-[#3f3f46]" />
                          <span className="truncate">{child.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {role === 'swe' && (
                  <code className="mt-1.5 block truncate rounded-md border border-white/[0.08] bg-[#0c0c0e] px-2 py-1 font-mono text-[10px] text-[#93c5fd]">
                    {selected.identity.selector}
                  </code>
                )}
              </div>

              {/* Clean Figma UI3 Design Inspector */}
              <FigmaInspector
                selected={selected}
                tokens={tokens}
                onReplayAnimation={() => {
                  previewEngine.replayAnimation(selected.identity.selector);
                }}
                onPreviewQuickEffect={(preview) => {
                  previewEngine.startTemporaryPreview(selected.identity.selector, preview);
                }}
                onClearPreviewQuickEffect={() => {
                  previewEngine.clearTemporaryPreview();
                }}
                onApplyValue={handleApplyValue}
                onAttachChip={handleAttachChip}
                onStartPointerDrag={handleStartPointerDrag}
                onRescanTokens={rescanTokens}
                requestedFeatureTab={requestedFeatureTab}
              />
            </>
          ) : (
            <div className={`px-4 text-center ${guideCollapsed ? 'py-3.5' : 'py-5'}`}>
              {isSiteDisabled ? (
                <>
                  <p className="text-xs font-medium text-[#fca5a5]">
                    {t('siteDisabledTitle')}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#71717a]">
                    {t('siteDisabledHintBefore')}
                    <span className="text-[#d4d4d8]">{t('siteDisabledHintAction')}</span>
                    {t('siteDisabledHintAfter')}
                  </p>
                </>
              ) : (
                <div className="text-left">
                  <p className="text-center text-xs font-semibold text-[#f4f4f5]">
                    {pickerSnapshot.enabled ? (
                      <>
                        {t('onboardingTitleActivePrefix')}
                        <span className="text-[#60a5fa]">{t('onboardingTitleActiveAction')}</span>
                        {t('onboardingTitleActiveSuffix')}
                      </>
                    ) : (
                      <>
                        {t('onboardingTitleIdlePrefix')}
                        <span className="text-[#60a5fa]">{t('onboardingTitleIdleAction')}</span>
                        {t('onboardingTitleIdleSuffix')}
                      </>
                    )}
                  </p>

                  {guideCollapsed ? (
                    <button
                      type="button"
                      onClick={toggleGuideCollapsed}
                      aria-expanded={false}
                      aria-label={t('onboardingExpandBtn')}
                      data-lensp-action="toggle-onboarding-guide"
                      className="mt-2.5 flex w-full items-center justify-between gap-2 rounded-[9px] border border-white/[0.06] bg-[#18181b]/90 px-3 py-2 text-left text-[11px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.05] hover:text-white"
                    >
                      <span>{t('onboardingGuideHeader')}</span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
                    </button>
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-[9px] border border-white/[0.06] bg-[#18181b]/90">
                      <ul className="flex flex-col gap-1.5 p-2.5 text-[11px] leading-relaxed text-[#a1a1aa]">
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep1Title')}
                          </span>{' '}
                          {t('onboardingStep1Body')}
                        </li>
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep2Title')}
                          </span>{' '}
                          {t('onboardingStep2BodyBefore')}{' '}
                          <kbd className="rounded bg-white/10 px-1 font-mono text-[10px] text-[#e4e4e7]">
                            Alt
                          </kbd>{' '}
                          {t('onboardingStep2BodyAfter')}
                        </li>
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep3Title')}
                          </span>{' '}
                          <kbd className="rounded bg-white/10 px-1 font-mono text-[10px] text-[#e4e4e7]">
                            Ctrl+Z
                          </kbd>{' '}
                          {t('onboardingStep3BodyMid')}{' '}
                          <kbd className="rounded bg-white/10 px-1 font-mono text-[10px] text-[#e4e4e7]">
                            Ctrl+Y
                          </kbd>{' '}
                          {t('onboardingStep3BodyEnd')}
                        </li>
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep4Title')}
                          </span>{' '}
                          {t('onboardingStep4Body')}
                        </li>
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep5Title')}
                          </span>{' '}
                          {t('onboardingStep5Body')}
                        </li>
                        <li>
                          <span className="font-medium text-[#e4e4e7]">
                            {t('onboardingStep6Title')}
                          </span>{' '}
                          {t('onboardingStep6Body')}
                        </li>
                      </ul>

                      <button
                        type="button"
                        onClick={toggleGuideCollapsed}
                        aria-expanded={true}
                        data-lensp-action="toggle-onboarding-guide"
                        className="flex w-full items-center justify-center gap-1 border-t border-white/[0.06] py-1.5 text-[10.5px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.04] hover:text-white"
                      >
                        <span>{t('onboardingCollapseBtn')}</span>
                        <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                      </button>
                    </div>
                  )}

                  {!guideCollapsed &&
                    window.location.hostname !== 'lensp-playground.trantrong.workers.dev' && (
                      <a
                        href="https://lensp-playground.trantrong.workers.dev"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-lensp-action="open-playground"
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#3b82f6]/35 bg-[#3b82f6]/12 px-2.5 py-1.5 text-center text-[11px] font-medium text-[#93c5fd] transition hover:border-[#60a5fa]/60 hover:bg-[#3b82f6]/20 hover:text-white"
                      >
                        {t('onboardingTryPlayground')}
                      </a>
                    )}
                </div>
              )}
            </div>
          )}

          {/* Role-Adaptive Change Queue — shown ONLY in overview state (not cluttering Component Inspector or Brand Kit) */}
          {!showBrandKit && !selected && queue.length > 0 && (
            <section
              className={`border-t border-white/[0.08] p-3 ${
                isSiteDisabled ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  title={t('queuePendingTooltip')}
                  className="whitespace-nowrap text-[11.5px] font-medium text-[#d4d4d8]"
                >
                  {t('queuePending', { n: queue.length })}
                </span>
                <RoleToggle role={role} onChange={setRole} />
              </div>

              {role === 'pm' ? (
                <ChangeQueuePM
                  items={queue}
                  onUpdateRationale={handleUpdateRationale}
                  onToggleStatus={handleToggleStatus}
                  onRevertItem={handleRevertItem}
                  onRevertProperty={handleRevertProperty}
                  onSelectItem={handleSelectQueueItem}
                />
              ) : (
                <ChangeQueueSWE
                  items={queue}
                  onRevertItem={handleRevertItem}
                  onRevertProperty={handleRevertProperty}
                  onSelectItem={handleSelectQueueItem}
                />
              )}
            </section>
          )}
        </div>

        {/* Persistent Warning Banner if GitHub commit succeeded but Host Auto-Deploy did NOT run */}
        {deployWarning && (
          <div className="shrink-0 border-t border-[#f59e0b]/30 bg-[#f59e0b]/10 px-3 py-2 text-[10.5px] leading-relaxed text-[#fde68a]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-[#fbbf24]">{t('deployWarnTitle')}</div>
                <p className="mt-0.5 text-[#fef3c7]/90">{deployWarning}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeployWarning(null)}
                aria-label="Dismiss deploy warning"
                className="shrink-0 rounded p-0.5 text-[#fbbf24]/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Sticky Always-Visible Sync / Publish Action Footer (zero scroll needed!) */}
        {((queue.length > 0 && activeSyncMode !== 'none') || syncingCode) && (
          <div className="shrink-0 border-t border-white/[0.08] bg-[#121215]/95 px-3 py-2.5 backdrop-blur-md">
            {syncingCode ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-3 py-2 text-[11px] text-[#e9d5ff]">
                <div className="flex min-w-0 items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#a78bfa]" />
                  <span className="truncate font-medium">
                    {syncStageText || t('saving')}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#c4b5fd]">
                  {Math.floor(syncElapsedSec / 60)}:{String(syncElapsedSec % 60).padStart(2, '0')}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selected || showBrandKit) {
                      setShowBrandKit(false);
                      setShowLayers(false);
                      picker.clearSelection();
                    }
                  }}
                  title={selected || showBrandKit ? t('backToListTooltip') : undefined}
                  className={`flex min-w-0 items-center gap-1.5 text-[11px] text-[#a1a1aa] ${
                    selected || showBrandKit ? 'cursor-pointer hover:text-white' : 'cursor-default'
                  }`}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        activeSyncMode === 'live_cloud'
                          ? '#06b6d4'
                          : activeSyncMode === 'github'
                            ? '#a855f7'
                            : '#3b82f6',
                    }}
                  />
                  <span className="truncate font-medium text-[#e4e4e7]">
                    {t('queuePending', {
                      n: queue.reduce((acc, item) => acc + item.changes.length, 0),
                    })}
                  </span>
                </button>
                <button
                  type="button"
                  data-lensp-action="sticky-sync-code"
                  onClick={() => setPendingConfirm({ kind: 'queue' })}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition ${
                    activeSyncMode === 'live_cloud'
                      ? 'bg-[#0891b2] hover:bg-[#0e7490]'
                      : activeSyncMode === 'github'
                        ? 'bg-[#7c3aed] hover:bg-[#6d28d9]'
                        : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>
                    {activeSyncMode === 'github' || activeSyncMode === 'live_cloud'
                      ? t('publishLiveBtn', {
                          n: queue.reduce((acc, item) => acc + item.changes.length, 0),
                        })
                      : t('saveCode', {
                          n: queue.reduce((acc, item) => acc + item.changes.length, 0),
                        })}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* 0. Collapsible Left AI Chat Drawer (collapses into compact top-left toggle pill) */}
      <ChatDrawer
        open={showChatDrawer}
        onOpen={() => setShowChatDrawer(true)}
        onClose={() => setShowChatDrawer(false)}
        provider={aiVault.activeProvider}
        providerName={getProviderPreset(aiVault.activeProvider).shortName}
        modelLabel={resolveActiveModelOption(aiVault).label}
        projectName={
          envMode === 'local' && bridgeHealth.online && bridgeHealth.projectName
            ? bridgeHealth.projectName
            : (activeProject?.name ?? siteKey)
        }
        isWebMode={aiVault.activeMode === 'web'}
        isLocalCodeMode={envMode === 'local' && bridgeHealth.online}
        messages={activeProject?.messages ?? []}
        loading={aiLoading}
        elapsedSec={aiElapsedSec}
        onStopWaiting={handleStopWaiting}
        error={aiError}
        onClearChat={handleClearProjectChat}
        onClearError={() => setAiError(null)}
        onPreviewImageOnPage={handlePreviewImageOnPage}
        onSaveImageToLocalCode={handleSaveImageToLocalCode}
        onApplyCodeBlockToLocal={handleApplyCodeBlockToLocal}
        onPreviewCodeBlock={handlePreviewCodeBlock}
        onUndoLocalCode={handleUndoLocalCode}
        onSyncLatestWebReply={handleSyncLatestWebReply}
        onOpenWebTab={() => {
          const target = getWebAiTarget(aiVault.activeWebTarget);
          void chrome.runtime
            .sendMessage<FocusWebAiTabRequest>({
              type: 'FOCUS_WEB_AI_TAB',
              siteKey: activeProject?.id ?? siteKey,
              targetId: target.id,
              fallbackUrl: activeProject?.linkedWebChatUrl || target.baseUrl,
            })
            .catch(() => {
              window.open(
                activeProject?.linkedWebChatUrl || target.baseUrl,
                '_blank',
                'noopener,noreferrer',
              );
            });
        }}
      />

      {/* 2. Floating Bottom-Center Prompt Composer (Flex centering — immune to host CSS / Shadow DOM) */}
      <div className="pointer-events-none fixed right-0 bottom-3 left-0 flex justify-center px-4">
        <div ref={promptBoxRef} className="pointer-events-auto w-full max-w-[560px]">
          {toastMessage && (
            <div className="mb-2 flex justify-center">
              <span className="rounded-full border border-white/12 bg-[#18181b]/95 px-3 py-1 text-[11px] font-medium text-[#e4e4e7] shadow-lg">
                {toastMessage}
              </span>
            </div>
          )}
          <PromptComposer
            promptText={promptText}
            onPromptChange={setPromptText}
            attachedChips={attachedChips}
            onDropChip={handleAttachChip}
            onRemoveChip={(id) =>
              setAttachedChips((prev) => {
                pushHistory({ kind: 'chips', prevChips: prev, label: 'remove chip from Prompt' });
                return prev.filter((c) => c.id !== id);
              })
            }
            queueCount={queue.length}
            isExternalDragHover={Boolean(activeDrag?.overPrompt)}
            siteKey={siteKey}
            autoRestricted={autoRestricted}
            isSiteDisabled={isSiteDisabled}
            envMode={envMode}
            onEnvModeChange={setEnvMode}
            bridgeHealth={bridgeHealth}
            onRefreshBridge={checkBridgeHealth}
            githubConfig={githubConfig}
            onSaveGitHubConfig={handleSaveGitHubConfig}
            liveCloudConfig={liveCloudConfig}
            onSaveLiveCloudConfig={handleSaveLiveCloudConfig}
            activeProject={activeProject}
            allProjects={allProjects}
            onSelectProject={handleSelectProject}
            onCreateProject={handleCreateProject}
            onUpdateProject={handleUpdateProject}
            aiVault={aiVault}
            onSaveAiVault={handleSaveAiVault}
            showChatDrawer={showChatDrawer}
            onToggleChatDrawer={() => setShowChatDrawer((prev) => !prev)}
            aiLoading={aiLoading}
            onSendToAi={handleSendToAi}
            onCopyPrompt={handleCopyFullPrompt}
            onCopyJson={handleCopyJson}
            onResetAll={handleResetAll}
          />
        </div>
      </div>

      {/* 4. Save / Publish Confirmation Modal */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          data-lensp-panel="confirm-sync-modal"
          onClick={() => setPendingConfirm(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setPendingConfirm(null);
          }}
          className="pointer-events-auto fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] overflow-hidden rounded-2xl border border-white/14 bg-[#161619] p-4 text-[#f4f4f5] shadow-2xl"
          >
            {(() => {
              const isLiveCloud =
                activeSyncMode === 'live_cloud' && Boolean(activeLiveCloudBinding);
              const isGithub = activeSyncMode === 'github' && Boolean(activeGitHubBinding);
              const isPr = isGithub && activeGitHubBinding?.publishMode === 'pr';
              const title = isLiveCloud
                ? t('confirmSyncTitleLive')
                : isPr
                  ? t('confirmSyncTitlePr')
                  : isGithub
                    ? t('confirmSyncTitleLive')
                    : t('confirmSyncTitleLocal');
              const note = isLiveCloud
                ? t('confirmSyncNoteLiveCloud', { site: siteKey })
                : isPr
                  ? t('confirmSyncNotePr')
                  : isGithub
                    ? t('confirmSyncNoteLive')
                    : t('confirmSyncNoteLocal');
              const actionLabel = isLiveCloud
                ? t('confirmActionLive')
                : isPr
                  ? t('confirmActionPr')
                  : isGithub
                    ? t('confirmActionLive')
                    : t('confirmActionLocal');
              const targetBadge = isLiveCloud
                ? t('confirmBadgeLiveCloud', { site: siteKey })
                : isGithub
                  ? `${activeGitHubBinding?.owner}/${activeGitHubBinding?.repo} · ${isPr ? 'PR' : activeGitHubBinding?.branch}`
                  : `Local · ${bridgeHealth.projectName || 'workspace'}`;

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">{title}</h3>
                      <span
                        className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                          isLiveCloud
                            ? 'bg-[#0891b2]/20 text-[#67e8f9]'
                            : isGithub
                              ? 'bg-[#7c3aed]/20 text-[#d8b4fe]'
                              : 'bg-[#22c55e]/15 text-[#4ade80]'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isLiveCloud
                              ? '#06b6d4'
                              : isGithub
                                ? '#a855f7'
                                : '#22c55e',
                          }}
                        />
                        {targetBadge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingConfirm(null)}
                      aria-label={t('confirmCancel')}
                      className="rounded-md p-1 text-[#71717a] transition hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#a1a1aa]">{note}</p>

                  <div className="mt-3 max-h-36 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#0e0e11] p-2.5 text-[11px]">
                    {pendingConfirm.kind === 'brand_kit' ? (
                      <div className="flex items-center justify-between gap-2 text-[#e4e4e7]">
                        <span>
                          {t('confirmBrandKitSummary', { n: pendingConfirm.kit.colors.length })}
                        </span>
                        <div className="flex items-center gap-1">
                          {pendingConfirm.kit.colors.slice(0, 5).map((c) => (
                            <span
                              key={c.id}
                              className="h-3 w-3 rounded-full border border-white/20"
                              style={{ backgroundColor: c.value }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        {queue.slice(0, 4).map((item) => (
                          <li key={item.id} className="truncate text-[#e4e4e7]">
                            <span className="font-medium text-white">
                              {item.element.friendlyLabel}
                            </span>
                            <span className="text-[#71717a]">
                              {' '}
                              — {item.changes.map((c) => `${c.property}: ${c.tokenAfter}`).join(', ')}
                            </span>
                          </li>
                        ))}
                        {queue.length > 4 && (
                          <li className="text-[10px] text-[#71717a]">
                            +{queue.length - 4} more...
                          </li>
                        )}
                      </ul>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      data-lensp-action="confirm-sync-cancel"
                      onClick={() => setPendingConfirm(null)}
                      className="rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.1] hover:text-white"
                    >
                      {t('confirmCancel')}
                    </button>
                    <button
                      type="button"
                      autoFocus
                      data-lensp-action="confirm-sync-proceed"
                      onClick={() => {
                        const action = pendingConfirm;
                        setPendingConfirm(null);
                        if (action.kind === 'brand_kit') {
                          void handleSaveAndSyncBrandKit(action.kit);
                        } else {
                          void handleSyncQueueToLocalCode();
                        }
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-[11px] font-semibold text-white transition ${
                        isLiveCloud
                          ? 'bg-[#0891b2] hover:bg-[#0e7490]'
                          : isGithub
                            ? 'bg-[#7c3aed] hover:bg-[#6d28d9]'
                            : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
                      }`}
                    >
                      {actionLabel}
                    </button>
                  </div>

                  <div className="mt-2.5 text-center text-[10px] text-[#71717a]">
                    {t('confirmFooterHint')}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3. Smooth Floating Ghost Pill while dragging Component or Property */}
      {activeDrag && (
        <div
          className="pointer-events-none fixed z-[2147483647] rounded-full border border-[#3b82f6] bg-[#18181b]/95 px-3 py-1 text-[11px] font-semibold text-white shadow-xl"
          style={{
            left: activeDrag.x,
            top: activeDrag.y,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {activeDrag.chip.label}
        </div>
      )}
    </div>
  );
}
