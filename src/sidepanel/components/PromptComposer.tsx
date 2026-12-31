import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Folder,
  FolderPlus,
  FolderX,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_VAULT,
  computeQuotaWindows,
  getActiveConnection,
  getProviderPreset,
  getWebAiTarget,
  type AiProviderId,
  type AiVaultState,
  type FetchProviderModelsRequest,
  type FetchProviderModelsResponse,
  type LocalBridgeHealth,
  type ProviderUsageStats,
  type ThinkingEffort,
  type WebAiTargetId,
} from '../../types/ai';
import type {
  GitHubConfig,
  GitHubRepoSummary,
  GitHubRequest,
  GitHubResponse,
} from '../../types/github';
import type {
  LiveCloudConfig,
  LiveCloudRequest,
  LiveCloudResponse,
} from '../../types/live-cloud';
import type { LensPProject } from '../../types/project';
import { useI18n } from '../../utils/i18n';
import { saveActiveSetupGuide } from '../../utils/storage';
import { AiBrandIcon } from './AiBrandIcon';
import type { AttachedPromptChip } from './FigmaInspector';
import {
  HostBrandIcon,
  detectSiteHostPlatform,
  detectSiteHostPlatformAsync,
  getHostDashboardUrl,
  getHostPlatformMeta,
  getOrderedHostPlatforms,
  injectLiveScriptIntoHtml,
  type DetectedHostResult,
  type HostPlatformId,
} from './HostBrandIcon';

interface PromptComposerProps {
  promptText: string;
  onPromptChange: (text: string) => void;
  attachedChips: AttachedPromptChip[];
  onDropChip: (chip: AttachedPromptChip) => void;
  onRemoveChip: (id: string) => void;
  queueCount: number;
  isExternalDragHover?: boolean;
  siteKey: string;
  autoRestricted: boolean;
  isSiteDisabled: boolean;
  onToggleSiteDisabled: () => Promise<void>;
  envMode: 'preview' | 'local' | 'github' | 'live_cloud';
  onEnvModeChange: (mode: 'preview' | 'local' | 'github' | 'live_cloud') => void;
  bridgeHealth: LocalBridgeHealth;
  onRefreshBridge: () => Promise<void>;
  githubConfig: GitHubConfig;
  onSaveGitHubConfig: (next: GitHubConfig, toast?: string) => Promise<void>;
  liveCloudConfig: LiveCloudConfig;
  onSaveLiveCloudConfig: (next: LiveCloudConfig, toast?: string) => Promise<void>;
  activeProject: LensPProject | null;
  allProjects: LensPProject[];
  onSelectProject: (projectId: string | null) => Promise<void>;
  onCreateProject: (name: string) => Promise<void>;
  onUpdateProject: (patch: Partial<LensPProject>, toast?: string) => Promise<void>;
  aiVault: AiVaultState;
  onSaveAiVault: (vault: AiVaultState, toast?: string) => Promise<void>;
  showChatDrawer: boolean;
  onToggleChatDrawer: () => void;
  aiLoading: boolean;
  onSendToAi: () => Promise<void>;
  onCopyPrompt: () => Promise<void>;
  onCopyJson: () => Promise<void>;
  onResetAll: () => void;
}

type PopoverMode = 'closed' | 'picker' | 'keys' | 'project' | 'env' | 'github';

const STANDARD_THINKING_LEVELS: { id: ThinkingEffort; label: string; hint?: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium', hint: 'Recommended' },
  { id: 'high', label: 'High' },
];

const CLAUDE_THINKING_LEVELS: { id: ThinkingEffort; label: string; hint?: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium', hint: 'Recommended' },
  { id: 'high', label: 'High' },
  { id: 'extra', label: 'Extra' },
  { id: 'max', label: 'Max', hint: '8× usage' },
];

const PROVIDER_TO_WEB_TARGET: Partial<Record<AiProviderId, WebAiTargetId>> = {
  gemini: 'gemini',
  openai: 'chatgpt',
  claude: 'claude',
  deepseek: 'deepseek',
  grok: 'grok',
  qwen: 'qwen',
};

const WEB_FIRST_PROVIDERS = AI_PROVIDER_PRESETS.filter(
  (p) => p.id !== 'custom' && p.id !== 'openrouter',
);

function ringColor(pct: number): string {
  return pct <= 15 ? '#ef4444' : pct <= 35 ? '#f59e0b' : '#22c55e';
}

/** Flat-cap mini Quota Ring (Antigravity / Quotacast style) */
function QuotaRing({
  pct,
  title,
  size = 16,
  showPct = false,
  pctPosition = 'right',
}: {
  pct: number;
  title: string;
  size?: number;
  showPct?: boolean;
  pctPosition?: 'left' | 'right';
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const color = ringColor(clamped);
  const radius = 6;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <span title={title} className="inline-flex items-center gap-1.5">
      {showPct && pctPosition === 'left' && (
        <span className="font-mono text-[10px] font-medium tabular-nums text-[#a1a1aa]">
          {clamped}%
        </span>
      )}
      <svg
        style={{ width: size, height: size }}
        className="-rotate-90 shrink-0"
        viewBox="0 0 16 16"
      >
        <circle
          cx="8"
          cy="8"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="2.2"
        />
        <circle
          cx="8"
          cy="8"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      {showPct && pctPosition === 'right' && (
        <span className="font-mono text-[10px] font-medium tabular-nums text-[#a1a1aa]">
          {clamped}%
        </span>
      )}
    </span>
  );
}

function DualQuotaFooter({
  stats,
  isWebOnly,
  webUrl,
  onManageKey,
  onDisconnectWeb,
  providerShortName,
}: {
  stats?: ProviderUsageStats;
  isWebOnly: boolean;
  webUrl?: string;
  onManageKey: () => void;
  onDisconnectWeb?: () => void;
  providerShortName: string;
}) {
  const { t } = useI18n();
  const q = computeQuotaWindows(stats);
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#161619] px-3 py-2">
      <div className="flex items-center gap-3.5">
        <div
          className="flex items-center gap-1.5"
          title={
            q.isHeaderBacked
              ? `5h quota (API): ${q.fiveHourPct}% remaining (${q.fiveHourUsed} reqs) · Reset: ${q.fiveHourResetLabel}`
              : `5h window: ${q.fiveHourUsed} sent · Reset: ${q.fiveHourResetLabel}`
          }
        >
          <QuotaRing pct={q.fiveHourPct} title={`5h: ${q.fiveHourPct}%`} size={20} />
          <div className="leading-tight">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#f4f4f5]">
                {q.fiveHourPct}%
              </span>
              <span className="text-[9px] font-medium text-[#71717a]">5h</span>
            </div>
            <div className="text-[9px] tabular-nums text-[#71717a]">
              {q.fiveHourResetLabel === 'Ready' ? t('readyLabel') : `↻ ${q.fiveHourResetLabel}`}
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-1.5"
          title={`Weekly (7-day) window: ${q.weeklyUsed} sent · Reset: ${q.weeklyResetLabel}`}
        >
          <QuotaRing pct={q.weeklyPct} title={`Weekly: ${q.weeklyPct}%`} size={20} />
          <div className="leading-tight">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#f4f4f5]">
                {q.weeklyPct}%
              </span>
              <span className="text-[9px] font-medium text-[#71717a]">7d</span>
            </div>
            <div className="text-[9px] tabular-nums text-[#71717a]">
              {q.weeklyResetLabel === 'Ready' ? t('readyLabel') : `↻ ${q.weeklyResetLabel}`}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {isWebOnly && webUrl && (
          <a
            href={webUrl}
            target="_blank"
            rel="noreferrer"
            title={`Open ${providerShortName} login page`}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Web</span>
          </a>
        )}
        {isWebOnly && onDisconnectWeb ? (
          <button
            type="button"
            onClick={onDisconnectWeb}
            title={`Disconnect ${providerShortName}`}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-[#71717a] transition hover:bg-white/[0.08] hover:text-[#f87171]"
          >
            <X className="h-3 w-3" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onManageKey}
            title={`Edit / Delete ${providerShortName} API Key`}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-[#71717a] transition hover:bg-white/[0.08] hover:text-white"
          >
            <KeyRound className="h-3 w-3" />
            <span>Key</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function PromptComposer({
  promptText,
  onPromptChange,
  attachedChips,
  onDropChip,
  onRemoveChip,
  queueCount,
  isExternalDragHover = false,
  siteKey,
  autoRestricted,
  isSiteDisabled,
  onToggleSiteDisabled,
  envMode,
  onEnvModeChange,
  bridgeHealth,
  onRefreshBridge,
  githubConfig,
  onSaveGitHubConfig,
  liveCloudConfig,
  onSaveLiveCloudConfig,
  activeProject,
  allProjects,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  aiVault,
  onSaveAiVault,
  showChatDrawer,
  onToggleChatDrawer,
  aiLoading,
  onSendToAi,
  onCopyPrompt,
  onCopyJson,
  onResetAll,
}: PromptComposerProps) {
  const { t, speechLang } = useI18n();
  const [isDragOver, setIsDragOver] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'prompt' | 'json' | string | null>(null);
  const [popoverMode, setPopoverMode] = useState<PopoverMode>('closed');
  const [pickerStep, setPickerStep] = useState<'providers' | 'models'>('providers');
  const [thinkingMenuModelId, setThinkingMenuModelId] = useState<string | null>(null);
  const [showMoreModels, setShowMoreModels] = useState(false);
  const [syncingModels, setSyncingModels] = useState(false);
  const [showNewProjectInput, setShowNewProjectInput] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [draftWebChatUrl, setDraftWebChatUrl] = useState(activeProject?.linkedWebChatUrl ?? '');
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [ghTokenDraft, setGhTokenDraft] = useState(githubConfig.token);
  const [ghRepoInput, setGhRepoInput] = useState(() => {
    const b = githubConfig.siteRepos[siteKey];
    return b ? `${b.owner}/${b.repo}` : '';
  });
  const [ghBranchInput, setGhBranchInput] = useState(
    () => githubConfig.siteRepos[siteKey]?.branch || 'main',
  );
  const [ghPublishMode, setGhPublishMode] = useState<'direct' | 'pr'>(
    () => githubConfig.siteRepos[siteKey]?.publishMode ?? 'direct',
  );
  const [ghDeployHookInput, setGhDeployHookInput] = useState(
    () => githubConfig.siteRepos[siteKey]?.deployHookUrl || '',
  );
  const [ghRepos, setGhRepos] = useState<GitHubRepoSummary[]>([]);
  const [ghLoadingRepos, setGhLoadingRepos] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);
  const [showManualGhToken, setShowManualGhToken] = useState(false);
  const [showGhAdvanced, setShowGhAdvanced] = useState(false);
  const [ghVerifyingRepo, setGhVerifyingRepo] = useState<string | null>(null);
  const [publishSetupTab, setPublishSetupTab] = useState<'live_cloud' | 'github'>('live_cloud');
  const [liveWizardStep, setLiveWizardStep] = useState<1 | 2 | 3>(1);
  const [liveShowConnectedCode, setLiveShowConnectedCode] = useState(false);
  const [detectedHost, setDetectedHost] = useState<DetectedHostResult | null>(() =>
    detectSiteHostPlatform({ hostname: window.location.hostname, doc: document }),
  );
  const [selectedHost, setSelectedHost] = useState<HostPlatformId | null>(null);
  const isThreeStepHost = selectedHost === 'cloudflare' || selectedHost === 'custom';
  const liveTotalSteps: 2 | 3 = isThreeStepHost ? 3 : 2;
  const liveVerifyStep: 2 | 3 = liveTotalSteps;
  const [showMoreHosts, setShowMoreHosts] = useState(false);
  const [showRawCode, setShowRawCode] = useState(false);
  const [liveRegistering, setLiveRegistering] = useState(false);
  const [liveVerifying, setLiveVerifying] = useState(false);
  const [liveScriptCopied, setLiveScriptCopied] = useState(false);
  const [livePromptCopied, setLivePromptCopied] = useState(false);
  const [liveHtmlDownloaded, setLiveHtmlDownloaded] = useState(false);
  const liveAutoInitSiteRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void detectSiteHostPlatformAsync().then((res) => {
      if (active && res) setDetectedHost(res);
    });
    return () => {
      active = false;
    };
  }, [siteKey]);
  const rawGitHubBinding = githubConfig.siteRepos[siteKey] ?? null;
  const activeGitHubBinding = rawGitHubBinding?.verifiedAt ? rawGitHubBinding : null;
  const rawLiveCloudBinding = liveCloudConfig.sites[siteKey] ?? null;
  const activeLiveCloudBinding = rawLiveCloudBinding?.verifiedAt ? rawLiveCloudBinding : null;
  const isLocalhostSite = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(siteKey);
  const oauthBaseUrl =
    (githubConfig.oauthWorkerUrl || 'https://lensp-github-oauth.trantrong.workers.dev').replace(
      /\/+$/,
      '',
    );

  const handleStartGitHubOAuth = () => {
    setGhError(null);
    const originParam = encodeURIComponent(window.location.origin);
    window.open(
      `${oauthBaseUrl}/auth/github?origin=${originParam}`,
      'lensp_github_oauth',
      'width=520,height=640,noopener=no',
    );
  };

  useEffect(() => {
    setGhTokenDraft(githubConfig.token);
    const b = githubConfig.siteRepos[siteKey];
    if (b) {
      setGhRepoInput(`${b.owner}/${b.repo}`);
      setGhBranchInput(b.branch || 'main');
      setGhPublishMode(b.publishMode ?? 'direct');
      setGhDeployHookInput(b.deployHookUrl || '');
    }
  }, [githubConfig, siteKey]);

  // Listen for 1-click OAuth callback strictly from our trusted OAuth Worker origin
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== oauthBaseUrl) return;
      if (ev.data?.type === 'LENSP_GITHUB_OAUTH_TOKEN' && typeof ev.data.token === 'string') {
        const tok = ev.data.token.trim();
        if (tok) {
          setGhTokenDraft(tok);
          setGhError(null);
          void handleLoadGitHubReposWithToken(tok);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [oauthBaseUrl]);

  const handleLoadGitHubReposWithToken = async (tok: string) => {
    if (!tok.trim()) {
      setGhError('Paste your GitHub token first.');
      return;
    }
    setGhLoadingRepos(true);
    setGhError(null);
    try {
      const res = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
        type: 'GITHUB_LIST_REPOS',
        token: tok.trim(),
      });
      if (!res?.ok || !res.repos) {
        setGhError(res?.error || 'Could not load repositories.');
      } else {
        setGhRepos(res.repos);
      }
    } catch {
      setGhError('Failed to reach GitHub API.');
    } finally {
      setGhLoadingRepos(false);
    }
  };

  const handleLoadGitHubRepos = () => handleLoadGitHubReposWithToken(ghTokenDraft);

  const handleRegisterLiveCloud = async () => {
    if (liveRegistering) return;
    setLiveRegistering(true);
    setGhError(null);
    try {
      const res = await chrome.runtime.sendMessage<LiveCloudRequest, LiveCloudResponse>({
        type: 'LIVE_CLOUD_REGISTER',
        workerUrl: liveCloudConfig.workerUrl,
        domain: siteKey,
      });
      if (!res?.ok || !res.siteId || !res.writeKey || !res.scriptTag || !res.scriptUrl) {
        setGhError(res?.error || t('liveCloudErrGenerate'));
        return;
      }
      await onSaveLiveCloudConfig({
        ...liveCloudConfig,
        sites: {
          ...liveCloudConfig.sites,
          [siteKey]: {
            siteId: res.siteId,
            writeKey: res.writeKey,
            scriptUrl: res.scriptUrl,
            scriptTag: res.scriptTag,
          },
        },
      });
    } catch {
      setGhError(t('liveCloudErrConnect'));
    } finally {
      setLiveRegistering(false);
    }
  };

  // Auto-generate site verification script immediately when opening Publish Live setup
  useEffect(() => {
    if (
      popoverMode === 'github' &&
      publishSetupTab === 'live_cloud' &&
      !rawLiveCloudBinding &&
      !liveRegistering &&
      liveAutoInitSiteRef.current !== siteKey
    ) {
      liveAutoInitSiteRef.current = siteKey;
      void handleRegisterLiveCloud();
    }
  }, [popoverMode, publishSetupTab, rawLiveCloudBinding, liveRegistering, siteKey]);

  const activeHostLabel = selectedHost
    ? detectedHost && detectedHost.id === selectedHost
      ? detectedHost.label
      : getHostPlatformMeta(selectedHost).name
    : detectedHost?.label || 'Website';

  const handleVerifyLiveCloudScript = async (silent = false) => {
    const binding = rawLiveCloudBinding;
    if (!binding || liveVerifying) return;
    setLiveVerifying(true);
    if (!silent) setGhError(null);
    try {
      let found =
        document.documentElement.getAttribute('data-lensp-live-site') === binding.siteId ||
        Boolean(document.querySelector(`script[src*="/s/${binding.siteId}.js"]`));

      // Also probe fresh same-origin HTML in case the owner just deployed the <script> without pressing F5 yet
      if (!found) {
        try {
          const res = await fetch(window.location.href, { cache: 'no-store' });
          if (res.ok) {
            const html = await res.text();
            if (html.includes(`/s/${binding.siteId}.js`)) {
              found = true;
              const liveScript = document.createElement('script');
              liveScript.src = binding.scriptUrl;
              liveScript.defer = true;
              (document.head || document.documentElement).appendChild(liveScript);
            }
          }
        } catch {
          // Ignore network error
        }
      }

      if (!found) {
        if (!silent) {
          onEnvModeChange('preview');
          setGhError(t('hostErrNotFound', { site: siteKey, platform: activeHostLabel }));
        }
        return;
      }
      const verifiedAt = new Date().toISOString();
      await onSaveLiveCloudConfig(
        {
          ...liveCloudConfig,
          sites: {
            ...liveCloudConfig.sites,
            [siteKey]: { ...binding, verifiedAt },
          },
        },
        t('liveCloudToastVerified', { site: siteKey }),
      );
      setLiveShowConnectedCode(false);
      setGhError(null);
      void saveActiveSetupGuide(null);
      onEnvModeChange('live_cloud');
      setPopoverMode('closed');
    } finally {
      setLiveVerifying(false);
    }
  };

  // Auto-verify seamlessly the moment the user returns to this tab after saving/publishing on their host!
  useEffect(() => {
    if (
      popoverMode !== 'github' ||
      publishSetupTab !== 'live_cloud' ||
      liveWizardStep !== liveVerifyStep ||
      !rawLiveCloudBinding ||
      Boolean(activeLiveCloudBinding)
    ) {
      return;
    }
    const onTabReturn = () => {
      if (document.visibilityState === 'visible') {
        void handleVerifyLiveCloudScript(true);
      }
    };
    window.addEventListener('focus', onTabReturn);
    document.addEventListener('visibilitychange', onTabReturn);
    return () => {
      window.removeEventListener('focus', onTabReturn);
      document.removeEventListener('visibilitychange', onTabReturn);
    };
  }, [
    popoverMode,
    publishSetupTab,
    liveWizardStep,
    liveVerifyStep,
    rawLiveCloudBinding,
    activeLiveCloudBinding,
  ]);

  const openPublishSetup = (preferEditTab?: 'live_cloud' | 'github') => {
    setGhError(null);
    setLiveShowConnectedCode(false);
    setShowRawCode(false);
    setShowMoreHosts(false);
    setLiveHtmlDownloaded(false);
    setLiveScriptCopied(false);
    setLiveWizardStep(1);

    if (preferEditTab === 'github') {
      setSelectedHost('github');
      setPublishSetupTab('github');
      setPopoverMode('github');
      if (githubConfig.token && ghRepos.length === 0) {
        void handleLoadGitHubReposWithToken(githubConfig.token);
      }
      return;
    }

    if (activeLiveCloudBinding) {
      setSelectedHost(detectedHost?.id ?? 'custom');
      setPublishSetupTab('live_cloud');
      setPopoverMode('github');
      return;
    }

    // Always open the Host Picker first on unconnected sites, with the detected host promoted to slot #1 (top-left)
    setSelectedHost(null);
    setPublishSetupTab('live_cloud');
    setPopoverMode('github');
  };

  const selectHostPlatform = (id: HostPlatformId) => {
    setGhError(null);
    setShowRawCode(false);
    setLiveHtmlDownloaded(false);
    setLiveScriptCopied(false);
    setSelectedHost(id);
    setLiveWizardStep(1);
    if (id === 'github' || id === 'vercel') {
      setPublishSetupTab('github');
      if (githubConfig.token && ghRepos.length === 0) {
        void handleLoadGitHubReposWithToken(githubConfig.token);
      }
    } else {
      setPublishSetupTab('live_cloud');
    }
  };

  const getHostSubtitle = (id: HostPlatformId): string => {
    const map: Record<HostPlatformId, Parameters<typeof t>[0]> = {
      github: 'hostSubGithub',
      cloudflare: 'hostSubCloudflare',
      vercel: 'hostSubVercel',
      wordpress: 'hostSubWordpress',
      shopify: 'hostSubShopify',
      framer: 'hostSubFramer',
      webflow: 'hostSubWebflow',
      wix: 'hostSubWix',
      lovable: 'hostSubLovable',
      custom: 'hostSubCustom',
    };
    return t(map[id]);
  };

  const getHostGuideText = (id: HostPlatformId): string => {
    const map: Record<HostPlatformId, Parameters<typeof t>[0]> = {
      github: 'ghNoticeBody',
      cloudflare: 'hostGuideCloudflare',
      vercel: 'hostGuideVercel',
      wordpress: 'hostGuideWordpress',
      shopify: 'hostGuideShopify',
      framer: 'hostGuideFramer',
      webflow: 'hostGuideWebflow',
      wix: 'hostGuideWix',
      lovable: 'hostGuideLovable',
      custom: 'hostGuideCustom',
    };
    return t(map[id]);
  };

  const handleDownloadPatchedHtml = async () => {
    if (!rawLiveCloudBinding) return;
    try {
      let rawHtml = '';
      try {
        const res = await fetch(window.location.href, { cache: 'no-store' });
        if (res.ok) rawHtml = await res.text();
      } catch {
        // Fallback to current document markup
      }
      if (!rawHtml.trim()) {
        rawHtml = `<!doctype html>\n${document.documentElement.outerHTML}`;
      }
      const patched = injectLiveScriptIntoHtml(rawHtml, rawLiveCloudBinding.scriptTag);
      const blob = new Blob([patched], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index.html';
      a.click();
      URL.revokeObjectURL(url);
      setLiveHtmlDownloaded(true);
      setGhError(null);
      setLiveWizardStep(2);
    } catch {
      void navigator.clipboard.writeText(rawLiveCloudBinding.scriptTag);
      setLiveScriptCopied(true);
      window.setTimeout(() => setLiveScriptCopied(false), 2000);
    }
  };

  const launchHostDashboardWithCopilot = (platform: HostPlatformId, dashboardUrl: string) => {
    if (!rawLiveCloudBinding) return;
    const isLovable = platform === 'lovable';
    const aiPrompt = t('liveAiPromptTemplate', { tag: rawLiveCloudBinding.scriptTag });
    const toCopy = isLovable ? aiPrompt : rawLiveCloudBinding.scriptTag;
    void navigator.clipboard.writeText(toCopy);
    setLiveScriptCopied(true);
    window.setTimeout(() => setLiveScriptCopied(false), 3000);
    void saveActiveSetupGuide({
      siteKey,
      platform,
      platformLabel: activeHostLabel,
      scriptTag: rawLiveCloudBinding.scriptTag,
      aiPrompt: isLovable ? aiPrompt : undefined,
      createdAt: Date.now(),
    });
    window.open(dashboardUrl, '_blank', 'noopener,noreferrer');
    setGhError(null);
    setLiveWizardStep(platform === 'cloudflare' || platform === 'custom' ? 3 : 2);
  };

  const collectPageFingerprints = (): { pageTitle: string; pageSnippets: string[] } => {
    const pageTitle = (document.title || '').trim();
    const snippets: string[] = [];
    const nodes = document.querySelectorAll('h1, h2, h3, p, a, button');
    for (const el of Array.from(nodes)) {
      if (el.closest('[data-lensp-ui="true"], #lensp-floating-ui-root, #vucc-overlay-root')) {
        continue;
      }
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt.length >= 8 && txt.length <= 90 && !snippets.includes(txt)) {
        snippets.push(txt);
        if (snippets.length >= 8) break;
      }
    }
    return { pageTitle, pageSnippets: snippets };
  };

  const clearSiteBindingOnMismatch = async () => {
    if (githubConfig.siteRepos[siteKey]) {
      const nextRepos = { ...githubConfig.siteRepos };
      delete nextRepos[siteKey];
      await onSaveGitHubConfig({ ...githubConfig, siteRepos: nextRepos });
    }
    onEnvModeChange('preview');
  };

  const handleQuickSelectRepo = async (repoItem: GitHubRepoSummary) => {
    const tok = ghTokenDraft.trim();
    if (!tok || ghVerifyingRepo) return;
    if (repoItem.canPush === false) {
      await clearSiteBindingOnMismatch();
      setGhError(t('ghErrReadOnly', { repo: repoItem.fullName }));
      return;
    }
    const hook = ghDeployHookInput.trim();
    if (hook && !hook.startsWith('https://')) {
      setGhError(t('ghErrHookHttps'));
      return;
    }
    setGhError(null);
    setGhVerifyingRepo(repoItem.fullName);
    try {
      const { pageTitle, pageSnippets } = collectPageFingerprints();
      const verifyRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
        type: 'GITHUB_VERIFY_REPO_MATCH',
        token: tok,
        owner: repoItem.owner,
        repo: repoItem.repo,
        branch: repoItem.defaultBranch || 'main',
        siteHost: siteKey,
        pageTitle,
        pageSnippets,
      });
      if (!verifyRes?.ok || !verifyRes.matched) {
        await clearSiteBindingOnMismatch();
        setGhError(t('ghErrMismatch', { repo: repoItem.fullName, site: siteKey }));
        return;
      }
    } finally {
      setGhVerifyingRepo(null);
    }

    const verifiedAt = new Date().toISOString();
    await onSaveGitHubConfig(
      {
        ...githubConfig,
        token: tok,
        siteRepos: {
          ...githubConfig.siteRepos,
          [siteKey]: {
            owner: repoItem.owner,
            repo: repoItem.repo,
            branch: repoItem.defaultBranch || 'main',
            publishMode: ghPublishMode,
            deployHookUrl: hook || undefined,
            authorizedAt: verifiedAt,
            verifiedAt,
          },
        },
      },
      t('ghToastVerified', { site: siteKey, repo: repoItem.fullName }),
    );
    onEnvModeChange('github');
    setPopoverMode('closed');
  };

  const handleSaveGitHubBinding = async () => {
    const tok = ghTokenDraft.trim();
    const cleaned = ghRepoInput.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
    const parts = cleaned.split('/').filter(Boolean);
    if (!tok) {
      setGhError('GitHub token is required.');
      return;
    }
    if (parts.length < 2) {
      setGhError('Pick a repo above or enter owner/repo.');
      return;
    }
    const hook = ghDeployHookInput.trim();
    if (hook && !hook.startsWith('https://')) {
      setGhError(t('ghErrHookHttps'));
      return;
    }
    const [owner, repo] = parts;
    const branch = ghBranchInput.trim() || 'main';
    setGhError(null);
    setGhVerifyingRepo(`${owner}/${repo}`);
    try {
      const { pageTitle, pageSnippets } = collectPageFingerprints();
      const verifyRes = await chrome.runtime.sendMessage<GitHubRequest, GitHubResponse>({
        type: 'GITHUB_VERIFY_REPO_MATCH',
        token: tok,
        owner,
        repo,
        branch,
        siteHost: siteKey,
        pageTitle,
        pageSnippets,
      });
      if (!verifyRes?.ok || !verifyRes.matched) {
        await clearSiteBindingOnMismatch();
        setGhError(t('ghErrMismatch', { repo: `${owner}/${repo}`, site: siteKey }));
        return;
      }
    } finally {
      setGhVerifyingRepo(null);
    }

    const verifiedAt = new Date().toISOString();
    await onSaveGitHubConfig(
      {
        ...githubConfig,
        token: tok,
        siteRepos: {
          ...githubConfig.siteRepos,
          [siteKey]: {
            owner,
            repo,
            branch,
            publishMode: ghPublishMode,
            deployHookUrl: hook || undefined,
            authorizedAt: verifiedAt,
            verifiedAt,
          },
        },
      },
      t('ghToastVerified', { site: siteKey, repo: `${owner}/${repo}` }),
    );
    onEnvModeChange('github');
    setPopoverMode('closed');
  };
  const speechRecRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const voiceBasePromptRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    return () => {
      try {
        speechRecRef.current?.abort();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      try {
        speechRecRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onresult: ((ev: {
          results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
        }) => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onresult: ((ev: {
          results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
        }) => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
    };

    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecCtor) {
      setVoiceNotice(t('promptVoiceUnsupported'));
      window.setTimeout(() => setVoiceNotice(null), 3500);
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = speechLang;
      rec.continuous = false;
      rec.interimResults = true;
      voiceBasePromptRef.current = promptText.trim();

      rec.onstart = () => {
        setIsListening(true);
        setVoiceNotice(null);
      };
      rec.onresult = (ev) => {
        const parts: string[] = [];
        for (let i = 0; i < ev.results.length; i += 1) {
          const t = ev.results[i]?.[0]?.transcript?.trim();
          if (t) parts.push(t);
        }
        const spoken = parts.join(' ').trim();
        const base = voiceBasePromptRef.current;
        onPromptChange(base ? `${base} ${spoken}` : spoken);
      };
      rec.onerror = (ev) => {
        setIsListening(false);
        const code = ev?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceNotice(t('promptVoiceMicDenied'));
        } else if (code !== 'no-speech' && code !== 'aborted') {
          setVoiceNotice('Could not capture voice, please try again.');
        }
        window.setTimeout(() => setVoiceNotice(null), 4000);
      };
      rec.onend = () => {
        setIsListening(false);
      };

      speechRecRef.current = rec;
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Could not start Microphone on this page.');
      window.setTimeout(() => setVoiceNotice(null), 3500);
    }
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 180;
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(26, nextHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [promptText, isSiteDisabled]);

  const activeConnection = useMemo(() => getActiveConnection(aiVault), [aiVault]);

  const [viewedProvider, setViewedProvider] = useState<AiProviderId>(aiVault.activeProvider);
  const [customModelInput, setCustomModelInput] = useState('');
  const [draftKey, setDraftKey] = useState('');
  const [draftEndpoint, setDraftEndpoint] = useState(
    aiVault.customEndpoint ?? getProviderPreset('custom').endpoint,
  );

  const activeDropHover = isDragOver || isExternalDragHover;
  const hasContent =
    promptText.trim().length > 0 || attachedChips.length > 0 || queueCount > 0;

  const activePreset = getProviderPreset(aiVault.activeProvider);
  const activeModelsPool = [
    ...(aiVault.activeMode === 'web' && activePreset.webModels
      ? activePreset.webModels
      : (aiVault.syncedModelsByProvider?.[aiVault.activeProvider] ?? activePreset.models)),
    ...(aiVault.activeMode === 'web' && activePreset.moreWebModels ? activePreset.moreWebModels : []),
  ];
  const rawActiveModelOption =
    activeModelsPool.find((m) => m.id === aiVault.activeModel) ??
    activePreset.models.find((m) => m.id === aiVault.activeModel) ??
    activePreset.webModels?.find((m) => m.id === aiVault.activeModel) ??
    activePreset.moreWebModels?.find((m) => m.id === aiVault.activeModel);
  const activeModelOption = rawActiveModelOption?.locked
    ? activeModelsPool.find((m) => !m.locked) ?? rawActiveModelOption
    : rawActiveModelOption;
  const activeWebTarget = getWebAiTarget(aiVault.activeWebTarget);
  const viewedPreset = getProviderPreset(viewedProvider);
  const viewedIsWebOnly = !Boolean(aiVault.keys[viewedProvider]?.trim());
  const viewedModels = viewedIsWebOnly
    ? (viewedPreset.webModels ?? viewedPreset.models)
    : (aiVault.syncedModelsByProvider?.[viewedProvider] ?? viewedPreset.models);
  const viewedMoreModels = viewedIsWebOnly ? (viewedPreset.moreWebModels ?? []) : [];
  const thinkingLevelsForViewed =
    viewedProvider === 'claude' ? CLAUDE_THINKING_LEVELS : STANDARD_THINKING_LEVELS;
  const allowCustomModelInput = viewedProvider === 'openrouter' || viewedProvider === 'custom';
  const connectedWebList = aiVault.connectedWebTargets ?? [];
  const isProviderConnected = (providerId: AiProviderId): boolean => {
    if (Boolean(aiVault.keys[providerId]?.trim())) return true;
    const webId = PROVIDER_TO_WEB_TARGET[providerId];
    return Boolean(webId && connectedWebList.includes(webId));
  };
  const hasAnyConnected =
    connectedWebList.length > 0 ||
    Object.values(aiVault.keys).some((k) => Boolean(k?.trim()));

  const openPickerMenu = () => {
    if (popoverMode !== 'closed') {
      setPopoverMode('closed');
      setThinkingMenuModelId(null);
      return;
    }
    setViewedProvider(aiVault.activeProvider);
    setThinkingMenuModelId(null);
    // New user (no provider connected yet) always lands on State 1 (Providers list);
    // if active provider is connected, open State 2 (Models) with <- Back arrow to State 1.
    setPickerStep(isProviderConnected(aiVault.activeProvider) ? 'models' : 'providers');
    setPopoverMode('picker');
  };

  const openKeyManager = (providerId?: AiProviderId) => {
    const target = providerId ?? viewedProvider ?? 'gemini';
    setViewedProvider(target);
    setDraftKey(aiVault.keys[target] ?? '');
    setDraftEndpoint(aiVault.customEndpoint ?? getProviderPreset('custom').endpoint);
    setPopoverMode('keys');
  };

  const handleConnectWebProvider = async (providerId: AiProviderId) => {
    const webTargetId = PROVIDER_TO_WEB_TARGET[providerId];
    if (!webTargetId) {
      openKeyManager(providerId);
      return;
    }
    const target = getWebAiTarget(webTargetId);
    const preset = getProviderPreset(providerId);
    // Open the provider's web login / chat page directly in a new tab
    window.open(target.baseUrl, '_blank', 'noopener,noreferrer');

    const nextConnected = Array.from(new Set([...(aiVault.connectedWebTargets ?? []), webTargetId]));
    const defaultWebModel = preset.webModels?.[0]?.id ?? preset.defaultModel;
    await onSaveAiVault(
      {
        ...aiVault,
        activeMode: 'web',
        activeWebTarget: webTargetId,
        activeProvider: providerId,
        activeModel: defaultWebModel,
        connectedWebTargets: nextConnected,
      },
      `Opened ${target.name} to sign in and connected with LensP`,
    );
    setViewedProvider(providerId);
    setThinkingMenuModelId(null);
    setPickerStep('models');
  };

  const handleDisconnectWebProvider = async (providerId: AiProviderId) => {
    const webTargetId = PROVIDER_TO_WEB_TARGET[providerId];
    if (!webTargetId) return;
    const nextConnected = (aiVault.connectedWebTargets ?? []).filter((id) => id !== webTargetId);
    await onSaveAiVault(
      {
        ...aiVault,
        connectedWebTargets: nextConnected,
      },
      `Disconnected ${getProviderPreset(providerId).shortName}`,
    );
    setThinkingMenuModelId(null);
    setPickerStep('providers');
  };

  const handleSelectWebTarget = async (targetId: WebAiTargetId) => {
    const target = getWebAiTarget(targetId);
    const nextConnected = Array.from(new Set([...(aiVault.connectedWebTargets ?? []), targetId]));
    await onSaveAiVault(
      {
        ...aiVault,
        activeMode: 'web',
        activeWebTarget: targetId,
        connectedWebTargets: nextConnected,
      },
      `Selected ${target.name} (no API Key needed)`,
    );
    setPopoverMode('closed');
  };

  const handleSelectModel = async (
    providerId: AiProviderId,
    modelId: string,
    effort?: ThinkingEffort,
  ) => {
    const hasKey = Boolean(aiVault.keys[providerId]?.trim());
    const webTargetId = PROVIDER_TO_WEB_TARGET[providerId];
    const isWebConnected = Boolean(webTargetId && (aiVault.connectedWebTargets ?? []).includes(webTargetId));

    if (!hasKey && !isWebConnected) {
      if (webTargetId) {
        await handleConnectWebProvider(providerId);
      } else {
        openKeyManager(providerId);
      }
      return;
    }

    const preset = getProviderPreset(providerId);
    const label =
      preset.webModels?.find((m) => m.id === modelId)?.label ??
      preset.moreWebModels?.find((m) => m.id === modelId)?.label ??
      aiVault.syncedModelsByProvider?.[providerId]?.find((m) => m.id === modelId)?.label ??
      preset.models.find((m) => m.id === modelId)?.label ??
      modelId;
    const nextEffort = effort ?? aiVault.thinkingEffort ?? 'medium';
    const effortCap = nextEffort.charAt(0).toUpperCase() + nextEffort.slice(1);

    await onSaveAiVault(
      {
        ...aiVault,
        activeMode: hasKey ? 'api' : 'web',
        activeWebTarget: webTargetId ?? aiVault.activeWebTarget,
        activeProvider: providerId,
        activeModel: modelId,
        thinkingEffort: nextEffort,
      },
      `Selected ${preset.shortName} · ${label} (${effortCap})`,
    );
    setThinkingMenuModelId(null);
    setShowMoreModels(false);
    setPopoverMode('closed');
  };

  const handleSyncProviderModels = async () => {
    if (syncingModels) return;
    setSyncingModels(true);
    setThinkingMenuModelId(null);
    setShowMoreModels(false);
    try {
      const res = await chrome.runtime.sendMessage<
        FetchProviderModelsRequest,
        FetchProviderModelsResponse
      >({
        type: 'FETCH_PROVIDER_MODELS',
        provider: viewedProvider,
        apiKey: aiVault.keys[viewedProvider],
        customEndpoint: aiVault.customEndpoint,
      });
      if (res?.ok && res.models.length > 0) {
        await onSaveAiVault(
          {
            ...aiVault,
            syncedModelsByProvider: {
              ...(aiVault.syncedModelsByProvider ?? {}),
              [viewedProvider]: res.models,
            },
          },
          `Synced ${res.models.length} models from ${res.source}`,
        );
      } else if (!res?.ok) {
        await onSaveAiVault(aiVault, res?.error || 'Model list is up to date');
      }
    } catch {
      await onSaveAiVault(aiVault, 'Model list is up to date');
    } finally {
      setSyncingModels(false);
    }
  };

  const handleSaveProviderKey = async () => {
    const trimmedKey = draftKey.trim();
    if (!trimmedKey) return;

    const preset = getProviderPreset(viewedProvider);
    const nextVault: AiVaultState = {
      ...aiVault,
      activeMode: 'api',
      activeProvider: viewedProvider,
      activeModel:
        aiVault.activeProvider === viewedProvider && aiVault.activeModel
          ? aiVault.activeModel
          : preset.defaultModel,
      keys: {
        ...aiVault.keys,
        [viewedProvider]: trimmedKey,
      },
      customEndpoint:
        viewedProvider === 'custom' ? draftEndpoint.trim() : aiVault.customEndpoint,
    };

    await onSaveAiVault(nextVault, `Saved ${preset.name} connection`);
    setPickerStep('models');
    setPopoverMode('picker');
  };

  const handleRemoveProviderKey = async (providerId: AiProviderId) => {
    const nextKeys = { ...aiVault.keys };
    delete nextKeys[providerId];
    const remainingIds = Object.keys(nextKeys).filter((k) =>
      Boolean(nextKeys[k as AiProviderId]?.trim()),
    ) as AiProviderId[];

    if (remainingIds.length === 0) {
      setDraftKey('');
      await onSaveAiVault(
        {
          ...DEFAULT_AI_VAULT,
          activeMode: 'web',
          activeWebTarget: aiVault.activeWebTarget,
        },
        'Switched to Web Account mode',
      );
      setPopoverMode('closed');
      return;
    }

    const nextActive =
      aiVault.activeProvider === providerId ? remainingIds[0] : aiVault.activeProvider;
    const nextPreset = getProviderPreset(nextActive);
    setDraftKey('');
    await onSaveAiVault(
      {
        ...aiVault,
        activeProvider: nextActive,
        activeModel:
          aiVault.activeProvider === providerId ? nextPreset.defaultModel : aiVault.activeModel,
        keys: nextKeys,
      },
      `Removed ${getProviderPreset(providerId).shortName} key`,
    );
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const rawChip = e.dataTransfer.getData('application/x-lensp-chip');
    if (rawChip) {
      try {
        const parsed = JSON.parse(rawChip) as AttachedPromptChip;
        onDropChip(parsed);
        return;
      } catch {
        // Fallback below
      }
    }

    const plain = e.dataTransfer.getData('text/plain')?.trim();
    if (plain) {
      onDropChip({
        id: `drop_${Date.now().toString(36)}`,
        label: plain.split('\n')[0].slice(0, 32),
        snippet: plain,
        kind: 'variant',
      });
    }
  };

  const openProjectPanel = () => {
    if (popoverMode === 'project') {
      setPopoverMode('closed');
      setShowNewProjectInput(false);
      return;
    }
    setShowNewProjectInput(false);
    setNewProjectName(siteKey);
    setDraftWebChatUrl(activeProject?.linkedWebChatUrl ?? '');
    setPopoverMode('project');
  };

  const handleCreateNewProject = async () => {
    const clean = newProjectName.trim() || siteKey;
    await onCreateProject(clean);
    setShowNewProjectInput(false);
    setPopoverMode('closed');
  };

  const handleSaveWebChatLink = async () => {
    if (!activeProject) return;
    await onUpdateProject(
      { linkedWebChatUrl: draftWebChatUrl.trim() || undefined },
      'Saved Web chat URL for project',
    );
    setPopoverMode('closed');
  };

  const handlePrimarySubmit = async () => {
    if (!hasContent || aiLoading) return;
    if (aiVault.activeMode === 'api' && !activeConnection) {
      openKeyManager(aiVault.activeProvider);
      return;
    }
    await onSendToAi();
  };

  const triggerCopyPrompt = async () => {
    if (!hasContent) return;
    await onCopyPrompt();
    setCopiedMode('prompt');
    setTimeout(() => setCopiedMode(null), 1600);
  };

  const triggerCopyJson = async () => {
    if (queueCount === 0) return;
    await onCopyJson();
    setCopiedMode('json');
    setTimeout(() => setCopiedMode(null), 1600);
  };

  const messages = activeProject?.messages ?? [];

  return (
    <div className="flex flex-col gap-2">
      {/* 0. Antigravity-style Project Picker Dropdown (Image 2 exact structure) */}
      {popoverMode === 'project' && (
        <div
          className="lp-glass-card w-[280px] overflow-hidden self-start"
          style={{ borderRadius: '14px' }}
        >
          <div className="max-h-48 overflow-y-auto p-1.5">
            {allProjects.length === 0 ? (
              <div className="px-2.5 py-2 text-[11px] text-[#71717a]">
                {t('noProjectsHint')}
              </div>
            ) : (
              allProjects.map((proj) => {
                const isCurrent = activeProject?.id === proj.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      void onSelectProject(proj.id);
                      setPopoverMode('closed');
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      isCurrent
                        ? 'bg-white/10 font-medium text-white'
                        : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Folder className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
                      <span className="truncate">{proj.name}</span>
                    </span>
                    {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                  </button>
                );
              })
            )}
          </div>

          {/* New Project Row */}
          <div className="border-t border-white/[0.08] p-1.5">
            {showNewProjectInput ? (
              <div className="flex items-center gap-1 px-1 py-0.5">
                <input
                  type="text"
                  autoFocus
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreateNewProject();
                    if (e.key === 'Escape') setShowNewProjectInput(false);
                  }}
                  placeholder={siteKey}
                  className="min-w-0 flex-1 rounded-md border border-white/15 bg-[#18181b] px-2 py-1 text-xs text-white focus:border-[#3b82f6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateNewProject()}
                  className="rounded-md bg-[#3b82f6] px-2 py-1 text-[11px] font-semibold text-white"
                >
                  {t('createLabel')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowNewProjectInput(true)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#d4d4d8] transition hover:bg-white/[0.06] hover:text-white"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[#a1a1aa]" />
                <span>New Project</span>
              </button>
            )}
          </div>

          {/* No Project Row */}
          <div className="border-t border-white/[0.08] p-1.5">
            <button
              type="button"
              onClick={() => {
                void onSelectProject(null);
                setPopoverMode('closed');
              }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[#d4d4d8] transition hover:bg-white/[0.06] hover:text-white"
            >
              <span className="flex items-center gap-2">
                <FolderX className="h-3.5 w-3.5 text-[#a1a1aa]" />
                <span>No Project</span>
              </span>
              {!activeProject && <Check className="h-3.5 w-3.5 text-white" />}
            </button>
          </div>

          {/* Optional Pinned Web Chat URL for active project */}
          {activeProject && (
            <div className="border-t border-white/[0.08] bg-[#161619] p-2">
              <div className="mb-1 text-[10px] text-[#71717a]">{t('fixedChatLinkOptional')}</div>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={draftWebChatUrl}
                  onChange={(e) => setDraftWebChatUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveWebChatLink();
                  }}
                  placeholder="https://chatgpt.com/c/..."
                  className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#121214] px-2 py-1 font-mono text-[10px] text-[#f4f4f5] placeholder:text-[#52525b] focus:border-[#3b82f6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveWebChatLink()}
                  className="rounded-md bg-white/10 px-2 py-1 text-[10px] font-medium text-white hover:bg-[#3b82f6]"
                >
                  {t('saveLabel')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1. Two-Step Drill-Down AI Picker (State 1: Providers with Ring or '+' -> State 2: Models + Side Thinking Submenu + 5h/Weekly Rings) */}
      {popoverMode === 'picker' && (
        <div className="relative self-start">
          <div
            className="lp-glass-card w-[308px] overflow-hidden"
            style={{ borderRadius: '14px' }}
          >
            {pickerStep === 'providers' ? (
              <>
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2">
                  <span className="text-[11px] font-medium text-[#a1a1aa]">{t('selectAiProvider')}</span>
                  <button
                    type="button"
                    onClick={() => setPopoverMode('closed')}
                    className="rounded p-0.5 text-[#71717a] hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto p-1.5">
                  <div className="flex flex-col gap-0.5">
                    {WEB_FIRST_PROVIDERS.map((preset) => {
                      const hasApiKey = Boolean(aiVault.keys[preset.id]?.trim());
                      const webTargetId = PROVIDER_TO_WEB_TARGET[preset.id];
                      const isWebConnected = Boolean(
                        webTargetId && connectedWebList.includes(webTargetId),
                      );
                      const isConnected = hasApiKey || isWebConnected;
                      const isCurrent = isConnected && aiVault.activeProvider === preset.id;
                      const quota = computeQuotaWindows(aiVault.usageByProvider?.[preset.id]);

                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (isConnected) {
                              setViewedProvider(preset.id);
                              setThinkingMenuModelId(null);
                              setPickerStep('models');
                            } else {
                              void handleConnectWebProvider(preset.id);
                            }
                          }}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                            isCurrent
                              ? 'bg-white/10 font-medium text-white'
                              : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <AiBrandIcon
                              provider={preset.id}
                              size={15}
                              className={isConnected ? '' : 'opacity-65'}
                            />
                            <span className="truncate">{preset.name}</span>
                          </span>

                          {isConnected ? (
                            <span className="flex shrink-0 items-center gap-1.5">
                              <QuotaRing
                                pct={quota.fiveHourPct}
                                showPct
                                pctPosition="left"
                                title={`5h: ${quota.fiveHourPct}% (${quota.fiveHourResetLabel}) · 7d: ${quota.weeklyPct}%`}
                              />
                              <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                            </span>
                          ) : (
                            <span
                              title={`Sign in to ${preset.shortName} on Web`}
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/12 bg-white/[0.04] text-[#a1a1aa] transition hover:border-white/25 hover:bg-white/12 hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Show connected API-only providers (OpenRouter / Custom) right in the list when configured */}
                    {(['openrouter', 'custom'] as AiProviderId[]).map((apiId) => {
                      if (!aiVault.keys[apiId]?.trim()) return null;
                      const preset = getProviderPreset(apiId);
                      const isCurrent =
                        aiVault.activeMode === 'api' && aiVault.activeProvider === apiId;
                      const quota = computeQuotaWindows(aiVault.usageByProvider?.[apiId]);
                      return (
                        <button
                          key={apiId}
                          type="button"
                          onClick={() => {
                            setViewedProvider(apiId);
                            setThinkingMenuModelId(null);
                            setPickerStep('models');
                          }}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                            isCurrent
                              ? 'bg-white/10 font-medium text-white'
                              : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <AiBrandIcon provider={apiId} size={15} />
                            <span className="truncate">{preset.name}</span>
                            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.2 text-[9px] font-semibold text-[#a1a1aa]">
                              API
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <QuotaRing
                              pct={quota.fiveHourPct}
                              showPct
                              pctPosition="left"
                              title={`5h: ${quota.fiveHourPct}% (${quota.fiveHourResetLabel}) · 7d: ${quota.weeklyPct}%`}
                            />
                            <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Action: Add Custom API / OpenRouter / API Key */}
                <button
                  type="button"
                  onClick={() => openKeyManager('openrouter')}
                  className="flex w-full items-center justify-between border-t border-white/[0.08] px-3 py-2 text-[11px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.05] hover:text-white"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('addCustomApi')}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                </button>
              </>
            ) : (
              <>
                {/* State 2: Selected Provider's Models + Antigravity Side Thinking Effort Menu + Dual 5h & Weekly Gauges */}
                <div className="flex items-center justify-between border-b border-white/[0.08] px-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      setThinkingMenuModelId(null);
                      setPickerStep('providers');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium text-[#e4e4e7] transition hover:bg-white/[0.08] hover:text-white"
                    title="Back to AI providers"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#a1a1aa]" />
                    <AiBrandIcon provider={viewedProvider} size={14} />
                    <span>{viewedPreset.name}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleSyncProviderModels()}
                      disabled={syncingModels}
                      title="Sync latest model list from provider"
                      className="rounded p-1 text-[#71717a] hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
                    >
                      <RotateCw className={`h-3 w-3 ${syncingModels ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setThinkingMenuModelId(null);
                        setShowMoreModels(false);
                        setPopoverMode('closed');
                      }}
                      className="rounded p-1 text-[#71717a] hover:bg-white/[0.08] hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Dual Quota Clocks: 5h + Weekly (Tuần) — placed right above the models list */}
                <DualQuotaFooter
                  stats={aiVault.usageByProvider?.[viewedProvider]}
                  isWebOnly={viewedIsWebOnly}
                  webUrl={
                    PROVIDER_TO_WEB_TARGET[viewedProvider]
                      ? getWebAiTarget(PROVIDER_TO_WEB_TARGET[viewedProvider]!).baseUrl
                      : undefined
                  }
                  providerShortName={viewedPreset.shortName}
                  onManageKey={() => openKeyManager(viewedProvider)}
                  onDisconnectWeb={() => void handleDisconnectWebProvider(viewedProvider)}
                />

                {/* Models of the selected provider ONLY */}
                <div className="max-h-56 overflow-y-auto p-1.5">
                  <div className="flex flex-col gap-0.5">
                    {viewedModels.map((m) => {
                      const isLocked = Boolean(m.locked);
                      const isCurrent =
                        !isLocked &&
                        aiVault.activeProvider === viewedProvider &&
                        aiVault.activeModel === m.id;
                      const isSubmenuOpen = !isLocked && thinkingMenuModelId === m.id;
                      const effortLabel =
                        (aiVault.thinkingEffort || 'medium').charAt(0).toUpperCase() +
                        (aiVault.thinkingEffort || 'medium').slice(1);

                      if (isLocked) {
                        return (
                          <div
                            key={m.id}
                            onMouseEnter={() => setThinkingMenuModelId(null)}
                            title={m.lockReason ? `Locked · ${m.lockReason}` : 'Model is locked'}
                            className="flex cursor-not-allowed items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#71717a] opacity-55"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                              <Lock className="h-3 w-3 shrink-0 text-[#71717a]" />
                              <span className="truncate">{m.label}</span>
                              {m.badge && (
                                <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.2 text-[9px] font-semibold text-[#a1a1aa]">
                                  {m.badge}
                                </span>
                              )}
                            </div>
                            <span className="shrink-0 text-[10px] text-[#52525b]">{t('lockedLabel')}</span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={m.id}
                          onMouseEnter={() => {
                            setShowMoreModels(false);
                            setThinkingMenuModelId(m.id);
                          }}
                          className={`flex items-center justify-between gap-1 rounded-lg px-2.5 py-1.5 text-xs transition ${
                            isCurrent || isSubmenuOpen
                              ? 'bg-white/10 text-white'
                              : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void handleSelectModel(viewedProvider, m.id)}
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                          >
                            <AiBrandIcon provider={viewedProvider} size={13} />
                            <span className={`truncate ${isCurrent ? 'font-semibold' : ''}`}>
                              {m.label}
                            </span>
                            <span className="shrink-0 text-[11px] text-[#71717a]">
                              {effortLabel}
                            </span>
                            {m.badge && (
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.2 text-[9px] font-semibold ${
                                  m.badge === 'Free' || m.badge === 'New'
                                    ? 'bg-[#22c55e]/15 text-[#4ade80]'
                                    : m.badge === 'Pro'
                                      ? 'bg-[#3b82f6]/18 text-[#93c5fd]'
                                      : 'bg-white/10 text-[#a1a1aa]'
                                }`}
                              >
                                {m.badge}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setThinkingMenuModelId((prev) => (prev === m.id ? null : m.id));
                            }}
                            title="Select Thinking effort"
                            className="flex shrink-0 items-center gap-0.5 rounded p-0.5 text-[#a1a1aa] hover:text-white"
                          >
                            {isCurrent ? (
                              <Check className="h-3.5 w-3.5 text-white" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                            )}
                          </button>
                        </div>
                      );
                    })}

                    {/* More models > row (groups legacy / secondary models cleanly like Claude) */}
                    {viewedMoreModels.length > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() => {
                          setThinkingMenuModelId(null);
                          setShowMoreModels(true);
                        }}
                        onClick={() => {
                          setThinkingMenuModelId(null);
                          setShowMoreModels((prev) => !prev);
                        }}
                        className={`mt-1 flex w-full items-center justify-between border-t border-white/[0.06] px-2.5 pt-2 pb-1 text-left text-xs transition ${
                          showMoreModels
                            ? 'text-white'
                            : 'text-[#a1a1aa] hover:text-white'
                        }`}
                      >
                        <span>More models ({viewedMoreModels.length})</span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                      </button>
                    )}

                    {allowCustomModelInput && (
                      <div className="mt-1 flex items-center gap-1 border-t border-white/[0.06] pt-1.5">
                        <input
                          type="text"
                          value={customModelInput}
                          onChange={(e) => setCustomModelInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && customModelInput.trim()) {
                              void handleSelectModel(viewedProvider, customModelInput.trim());
                              setCustomModelInput('');
                            }
                          }}
                          placeholder="Enter model ID..."
                          className="min-w-0 flex-1 rounded-md bg-[#18181b] px-2 py-1 font-mono text-[10px] text-[#f4f4f5] placeholder:text-[#52525b] focus:outline-none"
                        />
                        {customModelInput.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              void handleSelectModel(viewedProvider, customModelInput.trim());
                              setCustomModelInput('');
                            }}
                            className="rounded-md bg-[#3b82f6] px-2 py-1 text-[10px] font-semibold text-white"
                          >
                            {t('useLabel')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Floating Side Submenu for Thinking Effort (Antigravity / Claude pattern) */}
          {pickerStep === 'models' && thinkingMenuModelId && !showMoreModels && (
            <div
              className="lp-glass-card absolute top-[84px] w-[178px] overflow-hidden p-1.5"
              style={{ left: 'calc(100% + 6px)', borderRadius: '12px' }}
            >
              <div className="px-2 py-1 text-[10px] font-medium text-[#71717a]">
                Thinking effort
              </div>
              <div className="flex flex-col gap-0.5">
                {thinkingLevelsForViewed.map((lvl) => {
                  const isCurrentSelection =
                    aiVault.activeProvider === viewedProvider &&
                    aiVault.activeModel === thinkingMenuModelId &&
                    aiVault.thinkingEffort === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() =>
                        void handleSelectModel(viewedProvider, thinkingMenuModelId, lvl.id)
                      }
                      className={`flex items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isCurrentSelection
                          ? 'bg-white/10 font-semibold text-white'
                          : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{lvl.label}</span>
                        {lvl.hint && (
                          <span className="rounded bg-white/10 px-1 py-0.2 text-[9px] font-normal text-[#a1a1aa]">
                            {lvl.hint}
                          </span>
                        )}
                      </span>
                      {isCurrentSelection && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Floating Side Submenu for More Models (grouped cleanly like Claude) */}
          {pickerStep === 'models' && showMoreModels && viewedMoreModels.length > 0 && (
            <div
              className="lp-glass-card absolute bottom-0 max-h-64 w-[228px] overflow-y-auto p-1.5"
              style={{ left: 'calc(100% + 6px)', borderRadius: '12px' }}
            >
              <div className="px-2 py-1 text-[10px] font-medium text-[#71717a]">
                More models
              </div>
              <div className="flex flex-col gap-0.5">
                {viewedMoreModels.map((m) => {
                  const isLocked = Boolean(m.locked);
                  const isCurrent =
                    !isLocked &&
                    aiVault.activeProvider === viewedProvider &&
                    aiVault.activeModel === m.id;
                  if (isLocked) {
                    return (
                      <div
                        key={m.id}
                        title={m.lockReason ? `Locked · ${m.lockReason}` : 'Model is locked'}
                        className="flex cursor-not-allowed items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[#71717a] opacity-55"
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Lock className="h-3 w-3 shrink-0" />
                          <span className="truncate">{m.label}</span>
                        </span>
                        <span className="shrink-0 text-[9px] text-[#52525b]">{t('lockedLabel')}</span>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void handleSelectModel(viewedProvider, m.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isCurrent
                          ? 'bg-white/10 font-semibold text-white'
                          : 'text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="truncate">{m.label}</span>
                      {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Key Manager Popover */}
      {popoverMode === 'keys' && (
        <div className="lp-glass-card p-3.5" style={{ borderRadius: '16px' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f4f4f5]">
              <KeyRound className="h-3.5 w-3.5 text-[#60a5fa]" />
              <span>{t('manageApiKeys')}</span>
            </div>
            <button
              type="button"
              onClick={() => setPopoverMode('picker')}
              className="rounded-md px-1.5 py-0.5 text-[10px] text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white"
            >
              {t('backLabel')}
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {AI_PROVIDER_PRESETS.map((preset) => {
              const hasKey = Boolean(aiVault.keys[preset.id]?.trim());
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setViewedProvider(preset.id);
                    setDraftKey(aiVault.keys[preset.id] ?? '');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    viewedProvider === preset.id
                      ? 'bg-[#3b82f6] text-white'
                      : 'bg-[#222226] text-[#a1a1aa] hover:bg-[#2a2a2f] hover:text-white'
                  }`}
                >
                  {hasKey && (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: viewedProvider === preset.id ? '#ffffff' : '#22c55e',
                      }}
                    />
                  )}
                  <span>{preset.shortName}</span>
                  {preset.freeTier && !hasKey && (
                    <span
                      className={`rounded px-1 text-[9px] font-semibold ${
                        viewedProvider === preset.id
                          ? 'bg-white/20 text-white'
                          : 'bg-[#22c55e]/15 text-[#4ade80]'
                      }`}
                    >
                      Free
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#18181b] px-2.5 py-1.5 text-[11px]">
            <span className="text-[#a1a1aa]">Get {viewedPreset.name} API key:</span>
            <a
              href={viewedPreset.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#60a5fa] hover:underline"
            >
              <span>{t('openKeyPage')}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="mt-2.5">
            <label className="mb-1 block text-[10px] font-medium text-[#a1a1aa]">
              {viewedPreset.name} API Key
            </label>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveProviderKey();
              }}
              placeholder={viewedPreset.keyPlaceholder}
              className="w-full rounded-lg border border-white/12 bg-[#18181b] px-2.5 py-1.5 font-mono text-[11px] text-[#f4f4f5] focus:border-[#3b82f6] focus:outline-none"
            />
          </div>

          {viewedProvider === 'custom' && (
            <div className="mt-2">
              <label className="mb-1 block text-[10px] font-medium text-[#a1a1aa]">
                Endpoint (OpenAI-compatible)
              </label>
              <input
                type="text"
                value={draftEndpoint}
                onChange={(e) => setDraftEndpoint(e.target.value)}
                placeholder="https://openrouter.ai/api/v1/chat/completions"
                className="w-full rounded-lg border border-white/12 bg-[#18181b] px-2.5 py-1.5 font-mono text-[11px] text-[#f4f4f5] focus:border-[#3b82f6] focus:outline-none"
              />
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2">
            {PROVIDER_TO_WEB_TARGET[viewedProvider] ? (
              <button
                type="button"
                onClick={() => void handleSelectWebTarget(PROVIDER_TO_WEB_TARGET[viewedProvider]!)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                title="Open provider website using your Chrome account (no API Key needed)"
              >
                <Globe className="h-3 w-3" />
                <span>{t('quickWebLabel')}</span>
              </button>
            ) : (
              <span className="text-[10px] text-[#71717a]">
                {t('savedLocallyHint')}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              {Boolean(aiVault.keys[viewedProvider]?.trim()) && (
                <button
                  type="button"
                  onClick={() => handleRemoveProviderKey(viewedProvider)}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#f87171] hover:bg-[#f87171]/12"
                >
                  {t('deleteKeyLabel')}
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveProviderKey}
                disabled={!draftKey.trim()}
                className="rounded-lg bg-[#3b82f6] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#2563eb] disabled:opacity-40"
              >
                {t('saveLabel')} {viewedPreset.shortName}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Environment Mode Popover (Preview / Local Code V0.2 / GitHub V0.2 / Disable) */}
      {popoverMode === 'env' && (
        <div
          className="lp-glass-card w-[300px] overflow-hidden self-start"
          style={{ borderRadius: '14px' }}
        >
          <div className="p-1.5">
            <button
              type="button"
              onClick={() => {
                onEnvModeChange('preview');
                setPopoverMode('closed');
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                envMode === 'preview' && !isSiteDisabled
                  ? 'bg-white/10'
                  : 'hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                <div>
                  <div className="font-medium text-white">{t('envPreviewLabel')}</div>
                  <div className="text-[10px] text-[#a1a1aa]">{t('previewDesc')}</div>
                </div>
              </div>
              {envMode === 'preview' && !isSiteDisabled && <Check className="h-3.5 w-3.5 text-white" />}
            </button>

            {isLocalhostSite ? (
              <button
                type="button"
                onClick={() => {
                  if (bridgeHealth.online) {
                    onEnvModeChange('local');
                    setPopoverMode('closed');
                  } else {
                    void onRefreshBridge();
                  }
                }}
                className={`mt-0.5 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  envMode === 'local' && !isSiteDisabled
                    ? 'bg-white/10'
                    : bridgeHealth.online
                      ? 'hover:bg-white/[0.06]'
                      : 'opacity-70 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: bridgeHealth.online ? '#22c55e' : '#52525b' }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-medium text-white">
                      <span>{t('envLocalCodeLabel')}</span>
                      {bridgeHealth.online && bridgeHealth.projectName && (
                        <span className="truncate rounded bg-[#22c55e]/15 px-1.5 py-0.2 font-mono text-[9px] text-[#4ade80]">
                          {bridgeHealth.projectName}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#a1a1aa]">
                      {bridgeHealth.online
                        ? t('envLocalDescOnline')
                        : t('envLocalDescOffline')}
                    </div>
                  </div>
                </div>
                {envMode === 'local' && !isSiteDisabled ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-white" />
                ) : (
                  <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#a1a1aa]">
                    {bridgeHealth.online ? t('readyLabel') : t('envOfflineLabel')}
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                data-lensp-action="env-github-live"
                onClick={() => {
                  if (activeLiveCloudBinding) {
                    onEnvModeChange('live_cloud');
                    setPopoverMode('closed');
                  } else if (activeGitHubBinding && githubConfig.token) {
                    onEnvModeChange('github');
                    setPopoverMode('closed');
                  } else {
                    openPublishSetup();
                  }
                }}
                className={`mt-0.5 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  ((envMode === 'live_cloud' && activeLiveCloudBinding) ||
                    (envMode === 'github' && activeGitHubBinding)) &&
                  !isSiteDisabled
                    ? 'bg-white/10'
                    : 'hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: activeLiveCloudBinding
                        ? '#06b6d4'
                        : activeGitHubBinding
                          ? '#a855f7'
                          : '#6366f1',
                    }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-medium text-white">
                      <span>{t('envPublishLiveLabel')}</span>
                      {activeLiveCloudBinding ? (
                        <span className="truncate rounded bg-[#06b6d4]/20 px-1.5 py-0.2 text-[9px] font-medium text-[#67e8f9]">
                          {t('envInstantBadge')}
                        </span>
                      ) : (
                        activeGitHubBinding && (
                          <span className="truncate rounded bg-[#a855f7]/20 px-1.5 py-0.2 font-mono text-[9px] text-[#d8b4fe]">
                            {activeGitHubBinding.repo}
                          </span>
                        )
                      )}
                    </div>
                    <div className="text-[10px] text-[#a1a1aa]">
                      {activeLiveCloudBinding
                        ? t('envLiveCloudDesc')
                        : activeGitHubBinding
                          ? t('envGitHubDesc')
                          : t('envVerifyDesc')}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {(activeLiveCloudBinding || activeGitHubBinding) && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        openPublishSetup(activeLiveCloudBinding ? 'live_cloud' : 'github');
                      }}
                      className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#d4d4d8] hover:bg-white/20"
                    >
                      {t('envEditLabel')}
                    </span>
                  )}
                  {((envMode === 'live_cloud' && activeLiveCloudBinding) ||
                    (envMode === 'github' && activeGitHubBinding)) &&
                  !isSiteDisabled ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-white" />
                  ) : !activeLiveCloudBinding && !activeGitHubBinding ? (
                    <span className="rounded bg-[#7c3aed]/25 px-1.5 py-0.5 text-[9px] font-medium text-[#d8b4fe]">
                      {t('envConnectLabel')}
                    </span>
                  ) : null}
                </div>
              </button>
            )}
          </div>

          <div className="border-t border-white/[0.08] p-1.5">
            {autoRestricted ? (
              <div className="px-2.5 py-1.5 text-[10px] text-[#f87171]">
                {t('systemPageLocked')}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void onToggleSiteDisabled();
                  setPopoverMode('closed');
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                  <span className={isSiteDisabled ? 'font-medium text-[#60a5fa]' : 'text-[#f87171]'}>
                    {isSiteDisabled ? t('enableOnSite') : t('disableOnSite')}
                  </span>
                </span>
                {isSiteDisabled && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
            )}
          </div>
        </div>
      )}

      {popoverMode === 'github' && (
        <div
          data-lensp-panel="github-connect"
          className="mb-2 max-h-[calc(100vh-140px)] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#161619] p-3.5 shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setGhError(null);
                  if (publishSetupTab === 'live_cloud' && liveShowConnectedCode) {
                    setLiveShowConnectedCode(false);
                  } else if (publishSetupTab === 'live_cloud' && selectedHost && liveWizardStep > 1) {
                    setLiveWizardStep((liveWizardStep - 1) as 1 | 2);
                  } else if (selectedHost && !activeLiveCloudBinding) {
                    setSelectedHost(null);
                    setPublishSetupTab('live_cloud');
                  } else {
                    setPopoverMode('env');
                  }
                }}
                aria-label={t('backLabel')}
                className="rounded-md p-1 text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-white">
                {t('envPublishLiveLabel')} · {siteKey}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPopoverMode('closed')}
              aria-label={t('closeLabel')}
              className="rounded-md p-1 text-[#71717a] transition hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-3 text-[11px]">
            {publishSetupTab === 'live_cloud' ? (
              activeLiveCloudBinding && !liveShowConnectedCode ? (
                /* Connected Apple Summary View */
                <div className="flex flex-col gap-3">
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/10 p-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22c55e] text-[#052e16]">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-white">
                        {t('liveWizardConnectedTitle', { site: siteKey })}
                      </div>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#bbf7d0]">
                        {t('liveWizardConnectedBody')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setLiveShowConnectedCode(true);
                        setShowRawCode(true);
                        setLiveWizardStep(1);
                      }}
                      className="font-medium text-[#60a5fa] hover:underline"
                    >
                      {t('liveWizardViewCode')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSites = { ...liveCloudConfig.sites };
                        delete nextSites[siteKey];
                        liveAutoInitSiteRef.current = null;
                        setLiveShowConnectedCode(false);
                        setSelectedHost(detectedHost?.id ?? null);
                        setLiveWizardStep(1);
                        void onSaveLiveCloudConfig(
                          { ...liveCloudConfig, sites: nextSites },
                          t('liveCloudToastDisconnected', { site: siteKey }),
                        );
                        onEnvModeChange('preview');
                        setPopoverMode('closed');
                      }}
                      className="text-[#f87171] hover:underline"
                    >
                      {t('liveCloudDisconnect')}
                    </button>
                  </div>
                </div>
              ) : !selectedHost ? (
                /* Brand Logo Sign-In Style Host Picker (only shown when host wasn't auto-detected or user clicked Change) */
                <div className="flex flex-col gap-2.5">
                  <div>
                    <div className="text-[12px] font-semibold text-white">
                      {t('hostStepPickTitle')}
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#a1a1aa]">
                      {t('hostStepPickBody')}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {getOrderedHostPlatforms(detectedHost?.id ?? null, showMoreHosts).map((p) => {
                      const isDetected = detectedHost?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectHostPlatform(p.id)}
                          className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                            isDetected
                              ? 'border-[#0a84ff]/55 bg-[#0a84ff]/12 hover:bg-[#0a84ff]/20'
                              : 'border-white/[0.09] bg-[#1e1e22] hover:border-white/25 hover:bg-[#26262b]'
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)] ring-1 ring-black/5">
                            <HostBrandIcon platform={p.id} size={18} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-[11.5px] font-semibold text-white">
                                {p.name}
                              </span>
                              {isDetected && (
                                <span className="shrink-0 rounded-full bg-[#0a84ff] px-1.5 py-0.2 text-[8.5px] font-semibold text-white">
                                  {t('liveHostSuggestedBadge')}
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[9.5px] text-[#a1a1aa]">
                              {getHostSubtitle(p.id)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.07] pt-2 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setShowMoreHosts((prev) => !prev)}
                      className="font-medium text-[#60a5fa] hover:underline"
                    >
                      {showMoreHosts ? t('hostShowLess') : `${t('hostShowMore')} ▾`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onEnvModeChange('preview');
                        setPopoverMode('closed');
                      }}
                      className="text-[#71717a] hover:text-white"
                    >
                      {t('liveCloudStayPreview')}
                    </button>
                  </div>
                </div>
              ) : (
                /* 2-Step Direct Platform Grant Flow (Auto-detected or Chosen Host) */
                <div className="flex flex-col gap-3">
                  {/* Detected / Selected Host Identity Bar + Change Button */}
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1e1e22] px-2.5 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-white shadow-sm ring-1 ring-black/5">
                        <HostBrandIcon platform={selectedHost} size={14} />
                      </span>
                      <span className="truncate text-[11.5px] font-semibold text-white">
                        {detectedHost?.id === selectedHost
                          ? t('hostDetectedBadge', { platform: activeHostLabel })
                          : activeHostLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGhError(null);
                        setSelectedHost(null);
                        setLiveWizardStep(1);
                      }}
                      className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-medium text-[#60a5fa] transition hover:bg-white/[0.06]"
                    >
                      {t('hostChangeBtn')}
                    </button>
                  </div>

                  {/* Clean Honest Progress Bar: 3 steps for Download -> Upload -> Verify, 2 steps for 1-click Copy & Open */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-semibold text-[#60a5fa]">
                        {t('liveWizardStepOf', { step: liveWizardStep, total: liveTotalSteps })}
                      </span>
                      <span className="font-medium text-[#e4e4e7]">
                        {liveWizardStep === liveVerifyStep
                          ? t('liveWizardStep3Title')
                          : isThreeStepHost
                            ? liveWizardStep === 1
                              ? t('hostStep1DownloadTitle')
                              : t('hostStep2UploadTitle', { platform: activeHostLabel })
                            : t('hostStep1GrantTitle', { platform: activeHostLabel })}
                      </span>
                    </div>
                    <div
                      className={`grid gap-1.5 ${liveTotalSteps === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
                    >
                      {(liveTotalSteps === 3 ? [1, 2, 3] : [1, 2]).map((step) => (
                        <div
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            step <= liveWizardStep ? 'bg-[#0a84ff]' : 'bg-white/12'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* STEP 1: Download ready index.html (3-step hosts) OR Copy & Open Platform (2-step hosts) */}
                  {liveWizardStep === 1 && (
                    <div className="flex flex-col gap-2.5">
                      {!rawLiveCloudBinding ? (
                        liveRegistering ? (
                          <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0e0e11] py-4 text-[11px] text-[#93c5fd]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>{t('liveCloudGenerating')}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRegisterLiveCloud()}
                            className="flex w-full items-center justify-center rounded-xl bg-[#0a84ff] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0071e3]"
                          >
                            {t('liveCloudGenerateBtn', { site: siteKey })}
                          </button>
                        )
                      ) : (
                        <>
                          <p className="text-[11px] leading-relaxed text-[#d4d4d8]">
                            {isThreeStepHost
                              ? t('hostStep1DownloadBody')
                              : getHostGuideText(selectedHost)}
                          </p>

                          {(() => {
                            const dashboardUrl = getHostDashboardUrl(selectedHost, siteKey);
                            const isLovable = selectedHost === 'lovable';

                            if (isThreeStepHost) {
                              return (
                                <button
                                  type="button"
                                  onClick={() => void handleDownloadPatchedHtml()}
                                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a84ff] px-3 py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>{t('hostDownloadHtmlBtn')}</span>
                                </button>
                              );
                            }

                            if (dashboardUrl) {
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    launchHostDashboardWithCopilot(selectedHost, dashboardUrl)
                                  }
                                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a84ff] px-3 py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                                >
                                  {liveScriptCopied ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : (
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {liveScriptCopied
                                      ? t('hostCopiedAndOpenedBtn', { platform: activeHostLabel })
                                      : isLovable
                                        ? t('hostCopyPromptAndOpenBtn', {
                                            platform: activeHostLabel,
                                          })
                                        : t('hostCopyAndOpenBtn', { platform: activeHostLabel })}
                                  </span>
                                </button>
                              );
                            }

                            return !liveScriptCopied ? (
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard.writeText(
                                    rawLiveCloudBinding.scriptTag,
                                  );
                                  setLiveScriptCopied(true);
                                }}
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>{t('hostCopyCodeOnlyBtn')}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setGhError(null);
                                  setLiveWizardStep(liveVerifyStep);
                                }}
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                              >
                                <span>{t('liveWizardContinue')}</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            );
                          })()}

                          {/* Secondary options tucked cleanly behind a single quiet toggle so Primary CTA owns focus */}
                          {showRawCode && (
                            <div className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-[#141417] p-2.5">
                              {isThreeStepHost && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {selectedHost === 'cloudflare' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const cfUrl = getHostDashboardUrl('cloudflare', siteKey);
                                        if (cfUrl) launchHostDashboardWithCopilot('cloudflare', cfUrl);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.12] hover:text-white"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      <span>{t('hostOpenCloudflareBtn')}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const prompt = t('liveAiPromptTemplate', {
                                        tag: rawLiveCloudBinding.scriptTag,
                                      });
                                      void navigator.clipboard.writeText(prompt);
                                      setLivePromptCopied(true);
                                      window.setTimeout(() => setLivePromptCopied(false), 2400);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.12] hover:text-white"
                                  >
                                    {livePromptCopied ? (
                                      <Check className="h-3 w-3 text-[#4ade80]" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    <span>
                                      {livePromptCopied ? t('hostAltCopiedAi') : t('hostAltCopyAi')}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => selectHostPlatform('github')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2 py-1 text-[10.5px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.12] hover:text-white"
                                  >
                                    <HostBrandIcon platform="github" size={12} tone="light" />
                                    <span>{t('hostAltUseGithub')}</span>
                                  </button>
                                </div>
                              )}
                              <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#0c0c0e] px-2 py-1.5">
                                <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[10px] text-[#93c5fd]">
                                  {rawLiveCloudBinding.scriptTag}
                                </code>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard.writeText(rawLiveCloudBinding.scriptTag);
                                    setLiveScriptCopied(true);
                                    window.setTimeout(() => setLiveScriptCopied(false), 1800);
                                  }}
                                  className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-white/20"
                                >
                                  {liveScriptCopied ? t('liveCloudCopiedBtn') : t('liveCloudCopyBtn')}
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-0.5 text-[10.5px]">
                            <button
                              type="button"
                              onClick={() => setShowRawCode((prev) => !prev)}
                              className="text-[#71717a] transition hover:text-[#d4d4d8]"
                            >
                              {showRawCode
                                ? t('hostShowLess')
                                : `${t('hostMoreOptionsToggle')} ▾`}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setGhError(null);
                                setLiveWizardStep(liveVerifyStep);
                              }}
                              className="text-[#a1a1aa] transition hover:text-white"
                            >
                              {t('hostVerifyNowBtn')} ›
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* STEP 2 OF 3 (Cloudflare / Custom HTML only): Replace & Upload to Host */}
                  {isThreeStepHost && liveWizardStep === 2 && rawLiveCloudBinding && (
                    <div className="flex flex-col gap-2.5">
                      {liveHtmlDownloaded && (
                        <div className="flex items-center justify-between rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/10 px-2.5 py-1.5 text-[10.5px]">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#86efac]">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />
                            <span>{t('hostDownloadedHtmlBtn')}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleDownloadPatchedHtml()}
                            className="shrink-0 font-medium text-[#a1a1aa] transition hover:text-white"
                          >
                            {t('hostRedownloadBtn')}
                          </button>
                        </div>
                      )}

                      <p className="text-[11px] leading-relaxed text-[#d4d4d8]">
                        {selectedHost === 'cloudflare'
                          ? t('hostStep2CloudflareBody')
                          : t('hostStep2CustomBody')}
                      </p>

                      {(() => {
                        const dashboardUrl = getHostDashboardUrl(selectedHost, siteKey);
                        return dashboardUrl ? (
                          <button
                            type="button"
                            onClick={() => launchHostDashboardWithCopilot(selectedHost, dashboardUrl)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] px-3 py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{t('hostOpenCloudflareBtn')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setGhError(null);
                              setLiveWizardStep(3);
                            }}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a84ff] py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#0071e3]"
                          >
                            <span>{t('liveWizardContinue')}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        );
                      })()}

                      <div className="flex items-center justify-between pt-0.5 text-[10.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setGhError(null);
                            setLiveWizardStep(1);
                          }}
                          className="text-[#71717a] transition hover:text-[#d4d4d8]"
                        >
                          {t('liveWizardBack')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGhError(null);
                            setLiveWizardStep(3);
                          }}
                          className="text-[#a1a1aa] transition hover:text-white"
                        >
                          {t('hostVerifyNowBtn')} ›
                        </button>
                      </div>
                    </div>
                  )}

                  {/* FINAL STEP (Step 2/2 or Step 3/3): Auto-Verify on Tab Return + Manual Verify */}
                  {liveWizardStep === liveVerifyStep && (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-[11px] leading-relaxed text-[#d4d4d8]">
                        {t('hostAutoVerifyHint')}
                      </p>

                      <button
                        type="button"
                        disabled={liveVerifying}
                        onClick={() => void handleVerifyLiveCloudScript(false)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a84ff] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0071e3] disabled:opacity-60"
                      >
                        {liveVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>
                          {liveVerifying
                            ? t('liveWizardChecking', { site: siteKey })
                            : t('liveCloudStep2Btn')}
                        </span>
                      </button>

                      {ghError && (
                        <div className="rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 p-2.5 text-[10.5px] leading-relaxed text-[#fde68a]">
                          <div>{ghError}</div>
                          <button
                            type="button"
                            onClick={() => {
                              setGhError(null);
                              setLiveWizardStep(isThreeStepHost ? 2 : 1);
                            }}
                            className="mt-1.5 font-semibold text-white underline"
                          >
                            {t('liveWizardBack')} ·{' '}
                            {t('liveWizardStepOf', {
                              step: isThreeStepHost ? 2 : 1,
                              total: liveTotalSteps,
                            })}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setGhError(null);
                            setLiveWizardStep(isThreeStepHost ? 2 : 1);
                          }}
                          className="text-[#a1a1aa] hover:text-white"
                        >
                          {t('liveWizardBack')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSites = { ...liveCloudConfig.sites };
                            delete nextSites[siteKey];
                            liveAutoInitSiteRef.current = null;
                            setLiveWizardStep(1);
                            void onSaveLiveCloudConfig(
                              { ...liveCloudConfig, sites: nextSites },
                              t('liveCloudToastDisconnected', { site: siteKey }),
                            );
                            onEnvModeChange('preview');
                            setPopoverMode('closed');
                          }}
                          className="text-[#f87171] hover:underline"
                        >
                          {t('liveCloudDisconnect')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : (
              <>
            {/* Detected / Selected Host Bar for GitHub / Vercel OAuth */}
            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1e1e22] px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-white shadow-sm ring-1 ring-black/5">
                  <HostBrandIcon platform={selectedHost || 'github'} size={14} />
                </span>
                <span className="truncate text-[11.5px] font-semibold text-white">
                  {detectedHost && selectedHost && detectedHost.id === selectedHost
                    ? t('hostDetectedBadge', { platform: activeHostLabel })
                    : activeHostLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGhError(null);
                  setSelectedHost(null);
                  setPublishSetupTab('live_cloud');
                }}
                className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-medium text-[#60a5fa] transition hover:bg-white/[0.06]"
              >
                {t('hostChangeBtn')}
              </button>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#1a1a1f] px-2.5 py-2 text-[10.5px] leading-relaxed text-[#d4d4d8]">
              <div className="font-semibold text-white">
                {t('ghNoticeTitle', { site: siteKey })}
              </div>
              <div className="mt-0.5 text-[#a1a1aa]">
                {selectedHost === 'vercel' ? t('hostGuideVercel') : t('ghNoticeBody')}
              </div>
            </div>

            {/* Step 1: 1-Click Continue with GitHub (zero tokens needed!) */}
            {!ghTokenDraft ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  data-lensp-action="github-oauth-signin"
                  onClick={handleStartGitHubOAuth}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-semibold text-[#09090b] transition hover:bg-[#e4e4e7]"
                >
                  <HostBrandIcon platform="github" size={16} />
                  <span>{t('ghContinueBtn')}</span>
                </button>
                <div className="text-center text-[10px] text-[#71717a]">
                  {t('ghContinueHint')}
                </div>
                <div className="flex items-center justify-between pt-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setShowManualGhToken((prev) => !prev)}
                    className="text-[#a1a1aa] hover:text-white hover:underline"
                  >
                    {showManualGhToken ? t('ghHideManualToken') : t('ghShowManualToken')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGhError(null);
                      setSelectedHost(selectedHost === 'vercel' ? 'vercel' : 'custom');
                      setLiveWizardStep(1);
                      setPublishSetupTab('live_cloud');
                    }}
                    className="font-medium text-[#60a5fa] hover:underline"
                  >
                    {t('hostAltUseCode')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-[#22c55e]/25 bg-[#22c55e]/10 px-2.5 py-1.5 text-[10px] text-[#86efac]">
                <span>{t('ghSignedIn')}</span>
                <button
                  type="button"
                  onClick={() => {
                    setGhTokenDraft('');
                    setGhRepos([]);
                  }}
                  className="text-[#a1a1aa] hover:text-white hover:underline"
                >
                  {t('ghSwitchAccount')}
                </button>
              </div>
            )}

            {showManualGhToken && !ghTokenDraft && (
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={ghTokenDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGhTokenDraft(val);
                    if (/^(ghp_|github_pat_).{20,}/.test(val.trim())) {
                      void handleLoadGitHubReposWithToken(val.trim());
                    }
                  }}
                  placeholder="ghp_..."
                  className="min-w-0 flex-1 rounded-md border border-white/12 bg-[#0c0c0e] px-2.5 py-1.5 font-mono text-[11px] text-white placeholder:text-[#52525b] focus:border-[#7c3aed] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={ghLoadingRepos}
                  onClick={() => void handleLoadGitHubRepos()}
                  className="shrink-0 rounded-md bg-[#222226] px-2.5 py-1.5 text-[10px] font-medium text-[#e4e4e7] transition hover:bg-[#2a2a2f] disabled:opacity-50"
                >
                  {ghLoadingRepos ? '...' : t('ghLoadReposBtn')}
                </button>
              </div>
            )}

            {/* Step 2: 1-Click Pick Repository */}
            {ghLoadingRepos && (
              <div className="py-2 text-center text-[11px] text-[#a1a1aa]">
                {t('ghLoadingRepos')}
              </div>
            )}

            {ghRepos.length > 0 && (
              <div>
                <div className="mb-1 text-[10px] font-medium text-[#d4d4d8]">
                  {t('ghPickRepoLabel')}
                </div>
                <div className="max-h-36 overflow-y-auto rounded-lg border border-white/10 bg-[#0c0c0e] p-1">
                  {ghRepos.map((r) => {
                    const readOnly = r.canPush === false;
                    const isVerifying = ghVerifyingRepo === r.fullName;
                    return (
                      <button
                        key={r.fullName}
                        type="button"
                        disabled={readOnly || Boolean(ghVerifyingRepo)}
                        onClick={() => void handleQuickSelectRepo(r)}
                        className={`group flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11px] transition ${
                          readOnly
                            ? 'cursor-not-allowed text-[#52525b]'
                            : 'text-[#e4e4e7] hover:bg-[#7c3aed]/25 hover:text-white disabled:opacity-60'
                        }`}
                      >
                        <span className="truncate font-medium">{r.fullName}</span>
                        <span className="ml-2 shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-medium text-[#a1a1aa] group-hover:bg-[#7c3aed] group-hover:text-white">
                          {readOnly
                            ? t('ghReadOnly')
                            : isVerifying
                              ? t('ghVerifying')
                              : t('ghSelectRepo')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {ghTokenDraft && ghRepos.length === 0 && !ghLoadingRepos && (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={ghRepoInput}
                  onChange={(e) => setGhRepoInput(e.target.value)}
                  placeholder="owner/repo"
                  className="min-w-0 flex-1 rounded-md border border-white/12 bg-[#0c0c0e] px-2.5 py-1.5 font-mono text-[11px] text-white placeholder:text-[#52525b] focus:border-[#7c3aed] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveGitHubBinding()}
                  className="shrink-0 rounded-md bg-[#7c3aed] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#6d28d9]"
                >
                  {t('envConnectLabel')}
                </button>
              </div>
            )}

            {/* Bottom Footer: Switch to Code + Collapsible Advanced Options */}
            <div className="flex items-center justify-between pt-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => {
                  setGhError(null);
                  setSelectedHost(selectedHost === 'vercel' ? 'vercel' : 'custom');
                  setLiveWizardStep(1);
                  setPublishSetupTab('live_cloud');
                }}
                className="font-medium text-[#60a5fa] hover:underline"
              >
                {t('hostAltUseCode')}
              </button>
              <button
                type="button"
                onClick={() => setShowGhAdvanced((prev) => !prev)}
                className="text-[#71717a] hover:text-[#d4d4d8]"
              >
                {showGhAdvanced ? t('ghAdvancedHide') : t('ghAdvancedShow')}
              </button>
            </div>

            {showGhAdvanced && (
              <div className="flex flex-col gap-2 rounded-lg border border-white/[0.08] bg-[#0e0e11] p-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] text-[#a1a1aa]">
                    <span>{t('ghDeployHookLabel')}</span>
                    {activeGitHubBinding?.deployHookUrl && (
                      <span className="text-[9px] font-medium text-[#4ade80]">
                        {t('ghActiveBadge')}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={ghDeployHookInput}
                      onChange={(e) => setGhDeployHookInput(e.target.value)}
                      placeholder="https://api.cloudflare.com/client/v4/pages/webhooks/..."
                      className="min-w-0 flex-1 rounded-md border border-white/12 bg-[#0c0c0e] px-2.5 py-1.5 font-mono text-[10px] text-white placeholder:text-[#52525b] focus:border-[#7c3aed] focus:outline-none"
                    />
                    {activeGitHubBinding && (
                      <button
                        type="button"
                        onClick={() => {
                          const hook = ghDeployHookInput.trim();
                          if (hook && !hook.startsWith('https://')) {
                            setGhError(t('ghErrHookHttps'));
                            return;
                          }
                          setGhError(null);
                          void onSaveGitHubConfig(
                            {
                              ...githubConfig,
                              siteRepos: {
                                ...githubConfig.siteRepos,
                                [siteKey]: {
                                  ...activeGitHubBinding,
                                  publishMode: ghPublishMode,
                                  deployHookUrl: hook || undefined,
                                },
                              },
                            },
                            hook ? t('ghToastHookSaved') : t('ghToastHookRemoved'),
                          );
                          setPopoverMode('closed');
                        }}
                        className="shrink-0 rounded-md bg-[#222226] px-2.5 py-1.5 text-[10px] font-medium text-[#e4e4e7] transition hover:bg-[#7c3aed] hover:text-white"
                      >
                        {t('saveLabel')}
                      </button>
                    )}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between text-[10px] text-[#a1a1aa]">
                  <span className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={ghPublishMode === 'pr'}
                      onChange={(e) => setGhPublishMode(e.target.checked ? 'pr' : 'direct')}
                      className="accent-[#7c3aed]"
                    />
                    <span>{t('ghSafePrMode')}</span>
                  </span>
                  {activeGitHubBinding && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextRepos = { ...githubConfig.siteRepos };
                        delete nextRepos[siteKey];
                        void onSaveGitHubConfig(
                          { ...githubConfig, siteRepos: nextRepos },
                          t('ghToastDisconnected', { site: siteKey }),
                        );
                        onEnvModeChange('preview');
                        setPopoverMode('closed');
                      }}
                      className="text-[#f87171] hover:underline"
                    >
                      {t('ghDisconnect')}
                    </button>
                  )}
                </label>
              </div>
            )}
              </>
            )}

            {(publishSetupTab !== 'live_cloud' || liveWizardStep !== liveVerifyStep) && ghError && (
              <div className="text-[10px] text-[#f87171]">{ghError}</div>
            )}
          </div>
        </div>
      )}

      {/* Main Prompt Composer Shell (Antigravity Image 1 exact top context bar + inner composer) */}
      <div
        className="overflow-hidden border border-white/[0.11] bg-[#161619] shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
        style={{ borderRadius: '20px' }}
      >
        {/* Top Context Bar: Preview v · No Project v */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Select workspace mode"
              data-lensp-action="toggle-env-menu"
              onClick={() => {
                void onRefreshBridge();
                setPopoverMode((prev) => (prev === 'env' ? 'closed' : 'env'));
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-medium transition ${
                popoverMode === 'env'
                  ? 'bg-white/12 text-white'
                  : 'text-[#d4d4d8] hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Workspace mode and editing permissions on this page"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: isSiteDisabled
                    ? '#ef4444'
                    : envMode === 'local' && bridgeHealth.online
                      ? '#22c55e'
                      : envMode === 'live_cloud' && activeLiveCloudBinding
                        ? '#06b6d4'
                        : envMode === 'github' && activeGitHubBinding
                          ? '#a855f7'
                          : '#f59e0b',
                }}
              />
              <span className="max-w-[165px] truncate">
                {isSiteDisabled
                  ? t('promptDisabledBadge')
                  : envMode === 'local' && bridgeHealth.online
                    ? bridgeHealth.projectName
                      ? `Local · ${bridgeHealth.projectName}`
                      : t('envLocalCodeLabel')
                    : envMode === 'live_cloud' && activeLiveCloudBinding
                      ? t('envLiveInstantPill')
                      : envMode === 'github' && activeGitHubBinding
                        ? `Live · ${activeGitHubBinding.repo}`
                        : t('envPreviewLabel')}
              </span>
              <ChevronDown className="h-3 w-3 text-[#71717a]" />
            </button>

            <span className="text-[#3f3f46]">·</span>

            <button
              type="button"
              disabled={isSiteDisabled}
              onClick={openProjectPanel}
              aria-label="Select or create project"
              data-lensp-action="toggle-project-menu"
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${
                popoverMode === 'project'
                  ? 'bg-white/12 text-white'
                  : activeProject
                    ? 'text-[#f4f4f5] hover:bg-white/[0.08]'
                    : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Select or create a project (auto-created by site hostname when editing)"
            >
              <span>{activeProject ? activeProject.name : 'No Project'}</span>
              <ChevronDown className="h-3 w-3 text-[#71717a]" />
            </button>
          </div>

          {messages.length > 0 && !isSiteDisabled && (
            <button
              type="button"
              onClick={onToggleChatDrawer}
              title={showChatDrawer ? 'Collapse AI chat drawer' : 'Open AI chat drawer'}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition ${
                showChatDrawer
                  ? 'bg-white/12 text-white'
                  : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <MessageSquare className="h-3 w-3" />
              <span>{messages.length}</span>
            </button>
          )}
        </div>

        {/* Inner Prompt Box (Disabled cleanly on read-only sites or while Publish setup wizard is open) */}
        <div
          onDragOver={isSiteDisabled || popoverMode === 'github' ? undefined : handleDragOver}
          onDragLeave={isSiteDisabled || popoverMode === 'github' ? undefined : handleDragLeave}
          onDrop={isSiteDisabled || popoverMode === 'github' ? undefined : handleDrop}
          className={`mx-1.5 mb-1.5 flex flex-col gap-2 rounded-[15px] border bg-[#111113] px-3.5 pt-2.5 pb-2 transition ${
            popoverMode === 'github'
              ? 'pointer-events-none select-none border-white/[0.05] opacity-30'
              : isSiteDisabled
                ? 'border-white/[0.06] opacity-60'
                : activeDropHover
                  ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]/45'
                  : 'border-white/[0.09] focus-within:border-white/22'
          }`}
        >
          {isSiteDisabled ? (
            <div className="flex items-center justify-between py-2 text-xs text-[#71717a]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                <span>{t('promptDisabledBanner')}</span>
              </span>
            </div>
          ) : (
            <>
              {/* Attached Dragged Chips */}
              {attachedChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {attachedChips.map((chip) => (
                    <span
                      key={chip.id}
                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-white/12 bg-[#1c1c20] px-2 py-0.5 text-[11px] font-medium text-[#e4e4e7]"
                    >
                      <span className="truncate">{chip.label}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveChip(chip.id)}
                        className="rounded p-0.5 text-[#71717a] hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Prompt Input — auto-expands upward like Antigravity up to 180px */}
              <textarea
                ref={textareaRef}
                rows={1}
                aria-label={t('promptPlaceholder')}
                data-lensp-action="prompt-input"
                value={promptText}
                onChange={(e) => onPromptChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void handlePrimarySubmit();
                  }
                }}
                placeholder={t('promptPlaceholder')}
                className="min-h-[26px] max-h-[180px] w-full resize-none bg-transparent text-[13px] leading-relaxed text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none"
              />

              {voiceNotice && (
                <div className="px-0.5 text-[10px] font-medium text-[#fbbf24]">{voiceNotice}</div>
              )}

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[#a1a1aa]">
                  {/* Model / Web Account Selector Pill */}
                  <button
                    type="button"
                    onClick={openPickerMenu}
                    aria-label="Select AI provider and model"
                    data-lensp-action="toggle-ai-picker"
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-[#d4d4d8] transition hover:bg-white/[0.08] hover:text-white"
                    title="Choose Web Account (no Key) or API Key model"
                  >
                    {!hasAnyConnected ? (
                      <Sparkles className="h-3.5 w-3.5 text-[#71717a]" />
                    ) : (
                      <AiBrandIcon provider={aiVault.activeProvider} size={14} />
                    )}
                    <span className="max-w-[215px] truncate">
                      {!hasAnyConnected
                        ? t('promptChooseAi')
                        : `${activeModelOption?.label ?? aiVault.activeModel} · ${aiVault.thinkingEffort.charAt(0).toUpperCase() + aiVault.thinkingEffort.slice(1)}`}
                    </span>
                    {hasAnyConnected && isProviderConnected(aiVault.activeProvider) && (
                      <QuotaRing
                        pct={
                          computeQuotaWindows(aiVault.usageByProvider?.[aiVault.activeProvider])
                            .fiveHourPct
                        }
                        title={`5h quota: ${computeQuotaWindows(aiVault.usageByProvider?.[aiVault.activeProvider]).fiveHourPct}%`}
                      />
                    )}
                    <ChevronDown className="h-3 w-3 text-[#71717a]" />
                  </button>

                  {queueCount > 0 && (
                    <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#e4e4e7]">
                      {t('queueChangesCount', { n: queueCount })}
                    </span>
                  )}

                  {queueCount > 0 && (
                    <button
                      type="button"
                      onClick={triggerCopyJson}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                      title="Copy JSON Spec"
                    >
                      {copiedMode === 'json' ? (
                        <Check className="h-3 w-3 text-[#22c55e]" />
                      ) : (
                        <Braces className="h-3 w-3" />
                      )}
                      <span>{copiedMode === 'json' ? 'Copied' : 'JSON'}</span>
                    </button>
                  )}

                  {(queueCount > 0 || attachedChips.length > 0) && (
                    <button
                      type="button"
                      onClick={onResetAll}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-[#71717a] transition hover:bg-white/[0.08] hover:text-[#f87171]"
                      title={t('promptResetAllTooltip')}
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {hasContent && (
                    <button
                      type="button"
                      onClick={triggerCopyPrompt}
                      title={t('promptCopyTooltip')}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
                    >
                      {copiedMode === 'prompt' ? (
                        <Check className="h-3.5 w-3.5 text-[#22c55e]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={isListening ? t('promptVoiceStop') : t('promptVoiceStart')}
                    aria-pressed={isListening}
                    data-lensp-action="toggle-voice-mic"
                    title={isListening ? t('promptVoiceStop') : t('promptVoiceStart')}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                      isListening
                        ? 'animate-pulse bg-[#ef4444] text-white ring-2 ring-[#ef4444]/40'
                        : 'text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="h-3.5 w-3.5" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrimarySubmit}
                    disabled={!hasContent || aiLoading}
                    aria-label={t('promptSendAria')}
                    data-lensp-action="send-prompt"
                    title={
                      !hasAnyConnected
                        ? t('promptChooseAiFirst')
                        : aiVault.activeMode === 'web'
                          ? `${activeWebTarget.name} (Enter)`
                          : `${activePreset.shortName} (Enter)`
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3b82f6] text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#52525b]"
                  >
                    {aiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
