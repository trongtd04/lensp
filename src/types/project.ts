export interface ProjectChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  images?: string[];
  /** Extracted code blocks from AI reply (collapsed by default in UI) */
  codeBlocks?: { lang: string; code: string; appliedFile?: string }[];
  createdAt: string;
}

export interface LensPProject {
  id: string;
  siteKey: string;
  name: string;
  siteUrl: string;
  linkedWebChatUrl?: string;
  messages: ProjectChatMessage[];
  updatedAt: string;
}

export interface ProjectRegistry {
  projects: Record<string, LensPProject>;
  /** Maps siteKey (e.g. "trantrongportfolio.pages.dev") -> projectId for auto-resume */
  siteBindings: Record<string, string>;
  /** Sites where user explicitly disabled editing */
  disabledSites: Record<string, boolean>;
}

export const EMPTY_PROJECT_REGISTRY: ProjectRegistry = {
  projects: {},
  siteBindings: {},
  disabledSites: {},
};

const RESTRICTED_HOSTS = [
  'accounts.google.com',
  'chromewebstore.google.com',
  'chrome.google.com',
];

export function isAutoRestrictedSite(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
    return RESTRICTED_HOSTS.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
    );
  } catch {
    return true;
  }
}

export function getSiteKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.host || parsed.origin;
  } catch {
    return 'local-project';
  }
}

export function createProjectForSite(rawUrl: string, customName?: string): LensPProject {
  const siteKey = getSiteKey(rawUrl);
  const now = new Date().toISOString();
  return {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    siteKey,
    name: customName?.trim() || siteKey,
    siteUrl: rawUrl,
    messages: [],
    updatedAt: now,
  };
}
