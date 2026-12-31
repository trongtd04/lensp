import { DEFAULT_AI_VAULT, type AiConnectionConfig, type AiVaultState } from '../types/ai';
import type { BrandKit } from '../types/brand-kit';
import type { ChangeQueueState, UIChangeSpec } from '../types/change-spec';
import { EMPTY_GITHUB_CONFIG, type GitHubConfig } from '../types/github';
import { EMPTY_LIVE_CLOUD_CONFIG, type LiveCloudConfig } from '../types/live-cloud';
import type { SupportedCssProperty } from '../types/messages';
import { EMPTY_PROJECT_REGISTRY, type ProjectRegistry } from '../types/project';

export interface PersistedStyleOverride {
  selector: string;
  property: SupportedCssProperty;
  value: string;
}

export interface PersistedAiOverride {
  id: string;
  cssText: string;
  htmlSnippet: string;
  targetSelector: string;
}

export interface SitePublishedOverrides {
  siteKey: string;
  styles: PersistedStyleOverride[];
  aiPreviews: PersistedAiOverride[];
  updatedAt: string;
}

const STORAGE_PREFIX = 'lensp_queue:';
const PUBLISHED_OVERRIDES_PREFIX = 'lensp_published_overrides:';
const REGISTRY_KEY = 'lensp_project_registry';
const AI_VAULT_KEY = 'lensp_ai_vault';
const LEGACY_AI_CONFIG_KEY = 'lensp_ai_config';
const BRAND_KIT_PREFIX = 'lensp_brand_kit:';
const LOCALE_KEY = 'lensp_locale';
const GITHUB_CONFIG_KEY = 'lensp_github_config';
const LIVE_CLOUD_CONFIG_KEY = 'lensp_live_cloud_config';
export const SETUP_GUIDE_STORAGE_KEY = 'lensp_active_setup_guide';
const SETUP_GUIDE_TTL_MS = 20 * 60 * 1000;

export interface ActiveSetupGuide {
  siteKey: string;
  platform: string;
  platformLabel: string;
  scriptTag: string;
  aiPrompt?: string;
  createdAt: number;
}

export async function loadActiveSetupGuide(): Promise<ActiveSetupGuide | null> {
  try {
    let saved: ActiveSetupGuide | undefined;
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(SETUP_GUIDE_STORAGE_KEY);
      saved = result[SETUP_GUIDE_STORAGE_KEY] as ActiveSetupGuide | undefined;
    } else {
      const raw = localStorage.getItem(SETUP_GUIDE_STORAGE_KEY);
      saved = raw ? (JSON.parse(raw) as ActiveSetupGuide) : undefined;
    }
    if (!saved || typeof saved.siteKey !== 'string' || typeof saved.createdAt !== 'number') {
      return null;
    }
    if (Date.now() - saved.createdAt > SETUP_GUIDE_TTL_MS) {
      void saveActiveSetupGuide(null);
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export async function saveActiveSetupGuide(guide: ActiveSetupGuide | null): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      if (!guide) {
        await chrome.storage.local.remove(SETUP_GUIDE_STORAGE_KEY);
      } else {
        await chrome.storage.local.set({ [SETUP_GUIDE_STORAGE_KEY]: guide });
      }
      return;
    }
    if (!guide) {
      localStorage.removeItem(SETUP_GUIDE_STORAGE_KEY);
    } else {
      localStorage.setItem(SETUP_GUIDE_STORAGE_KEY, JSON.stringify(guide));
    }
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadLiveCloudConfig(): Promise<LiveCloudConfig> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(LIVE_CLOUD_CONFIG_KEY);
      const saved = result[LIVE_CLOUD_CONFIG_KEY] as Partial<LiveCloudConfig> | undefined;
      return {
        workerUrl: saved?.workerUrl || EMPTY_LIVE_CLOUD_CONFIG.workerUrl,
        sites: saved?.sites && typeof saved.sites === 'object' ? saved.sites : {},
      };
    }
    const raw = localStorage.getItem(LIVE_CLOUD_CONFIG_KEY);
    if (!raw) return EMPTY_LIVE_CLOUD_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LiveCloudConfig>;
    return {
      workerUrl: parsed.workerUrl || EMPTY_LIVE_CLOUD_CONFIG.workerUrl,
      sites: parsed.sites && typeof parsed.sites === 'object' ? parsed.sites : {},
    };
  } catch {
    return EMPTY_LIVE_CLOUD_CONFIG;
  }
}

export async function saveLiveCloudConfig(cfg: LiveCloudConfig): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [LIVE_CLOUD_CONFIG_KEY]: cfg });
      return;
    }
    localStorage.setItem(LIVE_CLOUD_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadGitHubConfig(): Promise<GitHubConfig> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(GITHUB_CONFIG_KEY);
      const saved = result[GITHUB_CONFIG_KEY] as Partial<GitHubConfig> | undefined;
      return {
        token: typeof saved?.token === 'string' ? saved.token : '',
        oauthWorkerUrl: typeof saved?.oauthWorkerUrl === 'string' ? saved.oauthWorkerUrl : '',
        siteRepos: saved?.siteRepos && typeof saved.siteRepos === 'object' ? saved.siteRepos : {},
      };
    }
    const raw = localStorage.getItem(GITHUB_CONFIG_KEY);
    if (!raw) return EMPTY_GITHUB_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GitHubConfig>;
    return {
      token: typeof parsed.token === 'string' ? parsed.token : '',
      oauthWorkerUrl: typeof parsed.oauthWorkerUrl === 'string' ? parsed.oauthWorkerUrl : '',
      siteRepos: parsed.siteRepos ?? {},
    };
  } catch {
    return EMPTY_GITHUB_CONFIG;
  }
}

export async function saveGitHubConfig(config: GitHubConfig): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [GITHUB_CONFIG_KEY]: config });
      return;
    }
    localStorage.setItem(GITHUB_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadLocale(): Promise<string | null> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(LOCALE_KEY);
      return typeof result[LOCALE_KEY] === 'string' ? result[LOCALE_KEY] : null;
    }
    return localStorage.getItem(LOCALE_KEY);
  } catch {
    return null;
  }
}

export async function saveLocale(locale: string): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [LOCALE_KEY]: locale });
      return;
    }
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function getPageKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl || 'unknown-page';
  }
}

export async function loadChangeQueue(pageKey: string): Promise<UIChangeSpec[]> {
  const key = `${STORAGE_PREFIX}${pageKey}`;
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(key);
      const state = result[key] as ChangeQueueState | undefined;
      return Array.isArray(state?.items) ? state.items : [];
    }
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChangeQueueState;
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export async function saveChangeQueue(pageKey: string, items: UIChangeSpec[]): Promise<void> {
  const key = `${STORAGE_PREFIX}${pageKey}`;
  const payload: ChangeQueueState = {
    pageKey,
    items,
    updatedAt: new Date().toISOString(),
  };

  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      if (items.length === 0) {
        await chrome.storage.local.remove(key);
      } else {
        await chrome.storage.local.set({ [key]: payload });
      }
      return;
    }

    if (items.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(payload));
    }
  } catch {
    // Ignore quota or restricted storage errors gracefully.
  }
}

export async function loadAiVault(): Promise<AiVaultState> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get([AI_VAULT_KEY, LEGACY_AI_CONFIG_KEY]);
      const vault = result[AI_VAULT_KEY] as Partial<AiVaultState> | undefined;
      if (vault && vault.keys) {
        return {
          ...DEFAULT_AI_VAULT,
          ...vault,
        };
      }

      const legacy = result[LEGACY_AI_CONFIG_KEY] as AiConnectionConfig | undefined;
      if (legacy?.provider && legacy.apiKey) {
        return {
          ...DEFAULT_AI_VAULT,
          activeMode: 'api',
          activeProvider: legacy.provider,
          activeModel: legacy.model,
          keys: { [legacy.provider]: legacy.apiKey },
          customEndpoint: legacy.customEndpoint,
        };
      }
      return DEFAULT_AI_VAULT;
    }
    const raw = localStorage.getItem(AI_VAULT_KEY);
    if (!raw) return DEFAULT_AI_VAULT;
    return { ...DEFAULT_AI_VAULT, ...(JSON.parse(raw) as Partial<AiVaultState>) };
  } catch {
    return DEFAULT_AI_VAULT;
  }
}

export async function saveAiVault(vault: AiVaultState | null): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      if (!vault) {
        await chrome.storage.local.remove([AI_VAULT_KEY, LEGACY_AI_CONFIG_KEY]);
      } else {
        await chrome.storage.local.set({ [AI_VAULT_KEY]: vault });
      }
      return;
    }
    if (!vault) {
      localStorage.removeItem(AI_VAULT_KEY);
    } else {
      localStorage.setItem(AI_VAULT_KEY, JSON.stringify(vault));
    }
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadProjectRegistry(): Promise<ProjectRegistry> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(REGISTRY_KEY);
      const saved = result[REGISTRY_KEY] as Partial<ProjectRegistry> | undefined;
      if (saved) {
        return {
          projects: saved.projects ?? {},
          siteBindings: saved.siteBindings ?? {},
          disabledSites: saved.disabledSites ?? {},
        };
      }
      return EMPTY_PROJECT_REGISTRY;
    }
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (!raw) return EMPTY_PROJECT_REGISTRY;
    const parsed = JSON.parse(raw) as Partial<ProjectRegistry>;
    return {
      projects: parsed.projects ?? {},
      siteBindings: parsed.siteBindings ?? {},
      disabledSites: parsed.disabledSites ?? {},
    };
  } catch {
    return EMPTY_PROJECT_REGISTRY;
  }
}

export async function saveProjectRegistry(registry: ProjectRegistry): Promise<void> {
  const trimmedProjects: ProjectRegistry['projects'] = {};
  for (const [id, proj] of Object.entries(registry.projects)) {
    const recentMsgs = proj.messages.slice(-40);
    // Keep base64 images only on the last 4 messages so chrome.storage.local never hits the 10 MB quota
    let keptImages = 0;
    const compactMsgs = [...recentMsgs]
      .reverse()
      .map((msg) => {
        if (!msg.images || msg.images.length === 0) return msg;
        if (keptImages < 4) {
          keptImages += msg.images.length;
          return msg;
        }
        return { ...msg, images: undefined };
      })
      .reverse();

    trimmedProjects[id] = {
      ...proj,
      messages: compactMsgs,
    };
  }
  const payload: ProjectRegistry = {
    projects: trimmedProjects,
    siteBindings: registry.siteBindings,
    disabledSites: registry.disabledSites,
  };
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [REGISTRY_KEY]: payload });
      return;
    }
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadBrandKit(siteKey: string): Promise<BrandKit | null> {
  const key = `${BRAND_KIT_PREFIX}${siteKey}`;
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(key);
      return (result[key] as BrandKit | undefined) ?? null;
    }
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as BrandKit) : null;
  } catch {
    return null;
  }
}

export async function saveBrandKit(siteKey: string, kit: BrandKit): Promise<void> {
  const key = `${BRAND_KIT_PREFIX}${siteKey}`;
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [key]: kit });
      return;
    }
    localStorage.setItem(key, JSON.stringify(kit));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function loadPublishedOverrides(
  siteKey: string,
): Promise<SitePublishedOverrides | null> {
  const key = `${PUBLISHED_OVERRIDES_PREFIX}${siteKey}`;
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(key);
      return (result[key] as SitePublishedOverrides | undefined) ?? null;
    }
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as SitePublishedOverrides) : null;
  } catch {
    return null;
  }
}

export async function savePublishedOverrides(
  siteKey: string,
  data: SitePublishedOverrides | null,
): Promise<void> {
  const key = `${PUBLISHED_OVERRIDES_PREFIX}${siteKey}`;
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      if (!data || (data.styles.length === 0 && data.aiPreviews.length === 0)) {
        await chrome.storage.local.remove(key);
      } else {
        await chrome.storage.local.set({ [key]: data });
      }
      return;
    }
    if (!data || (data.styles.length === 0 && data.aiPreviews.length === 0)) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // Ignore storage errors gracefully.
  }
}
