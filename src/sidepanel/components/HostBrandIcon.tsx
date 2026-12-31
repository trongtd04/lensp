import type { ReactNode } from 'react';

export type HostPlatformId =
  | 'github'
  | 'cloudflare'
  | 'vercel'
  | 'wordpress'
  | 'shopify'
  | 'framer'
  | 'webflow'
  | 'wix'
  | 'lovable'
  | 'custom';

export interface HostPlatformMeta {
  id: HostPlatformId;
  name: string;
  primary: boolean;
  prefersGitHubOAuth?: boolean;
  isAiHosted?: boolean;
  accentBg: string;
}

export const HOST_PLATFORMS: HostPlatformMeta[] = [
  { id: 'github', name: 'GitHub', primary: true, prefersGitHubOAuth: true, accentBg: '#24292F' },
  { id: 'cloudflare', name: 'Cloudflare', primary: true, accentBg: '#F38020' },
  { id: 'vercel', name: 'Vercel / Netlify', primary: true, prefersGitHubOAuth: true, accentBg: '#18181B' },
  { id: 'wordpress', name: 'WordPress', primary: true, accentBg: '#3858E9' },
  { id: 'shopify', name: 'Shopify', primary: true, accentBg: '#95BF47' },
  { id: 'framer', name: 'Framer', primary: true, accentBg: '#0099FF' },
  { id: 'webflow', name: 'Webflow', primary: false, accentBg: '#146EF5' },
  { id: 'wix', name: 'Wix', primary: false, accentBg: '#18181B' },
  { id: 'lovable', name: 'Lovable', primary: false, isAiHosted: true, accentBg: '#FF4D8D' },
  { id: 'custom', name: 'HTML / Hosting', primary: false, accentBg: '#27272A' },
];

export function getHostPlatformMeta(id: HostPlatformId): HostPlatformMeta {
  return HOST_PLATFORMS.find((p) => p.id === id) ?? HOST_PLATFORMS[HOST_PLATFORMS.length - 1];
}

/**
 * Returns the direct settings/dashboard deep-link for a hosting platform.
 * If the user is not signed in, the platform prompts sign-in and redirects back to the target page.
 */
export function getHostDashboardUrl(platformId: HostPlatformId, siteHost: string): string {
  const cleanHost = siteHost.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
  switch (platformId) {
    case 'wordpress':
      return cleanHost
        ? `https://${cleanHost}/wp-admin/plugin-install.php?s=wpcode&tab=search&type=term`
        : '';
    case 'shopify':
      return cleanHost ? `https://${cleanHost}/admin/themes` : '';
    case 'cloudflare':
      return 'https://dash.cloudflare.com/?to=/:account/workers-and-pages';
    case 'vercel':
      return 'https://vercel.com/dashboard';
    case 'framer':
      return 'https://framer.com/projects';
    case 'webflow':
      return 'https://webflow.com/dashboard';
    case 'wix':
      return 'https://manage.wix.com/dashboard/';
    case 'lovable':
      return 'https://lovable.dev/dashboard';
    case 'github':
    case 'custom':
    default:
      return '';
  }
}

/**
 * Checks whether a tab URL is the admin/dashboard of the given hosting platform
 * so the LensP Setup Co-Pilot card ONLY floats where the user needs step-by-step guidance.
 */
export function isMatchingHostDashboard(
  platformId: string,
  href: string,
  targetSiteKey: string,
): boolean {
  try {
    const u = new URL(href);
    const h = u.hostname.toLowerCase();
    const p = u.pathname.toLowerCase();
    const targetHost = targetSiteKey.replace(/^https?:\/\//i, '').replace(/[:/].*$/, '').toLowerCase();

    switch (platformId) {
      case 'cloudflare':
        return h === 'dash.cloudflare.com';
      case 'framer':
        return h === 'framer.com' || h.endsWith('.framer.com');
      case 'webflow':
        return h === 'webflow.com' || h.endsWith('.webflow.com');
      case 'wix':
        return h === 'manage.wix.com' || h.endsWith('.wix.com');
      case 'shopify':
        return h === 'admin.shopify.com' || (Boolean(targetHost) && h === targetHost && p.startsWith('/admin'));
      case 'wordpress':
        return p.includes('/wp-admin') || p.includes('wp-login.php');
      case 'lovable':
        return h === 'lovable.dev' || h.endsWith('.lovable.dev');
      case 'vercel':
        return h === 'vercel.com' || h === 'app.netlify.com';
      default:
        return false;
    }
  } catch {
    return false;
  }
}

/** Safely injects a 1-line LensP Live Cloud <script> right into <head> of an HTML file without duplicating. */
export function injectLiveScriptIntoHtml(html: string, scriptTag: string): string {
  const trimmed = scriptTag.trim();
  if (!trimmed) return html;
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  if (srcMatch && html.includes(srcMatch[1])) {
    return html;
  }
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (m) => `${m}\n${trimmed}`);
  }
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${trimmed}\n</head>`);
  }
  return `${trimmed}\n${html}`;
}

export interface DetectedHostResult {
  id: HostPlatformId;
  label: string;
}

/**
 * Pure deterministic website host detector using DOM fingerprints, hostname, and optional HTTP headers.
 * Checks specific platforms first (WordPress, Shopify, Webflow, Framer, Wix, Lovable) before generic hosts
 * so sites behind Cloudflare DNS proxy are never misclassified as Cloudflare Pages.
 */
export function detectSiteHostPlatform(opts: {
  hostname: string;
  doc?: Document;
  headers?: Record<string, string>;
}): DetectedHostResult | null {
  const host = (opts.hostname || '').toLowerCase();
  const doc = opts.doc;
  const hdrs: Record<string, string> = {};
  if (opts.headers) {
    for (const [k, v] of Object.entries(opts.headers)) {
      hdrs[k.toLowerCase()] = (v || '').toLowerCase();
    }
  }

  const gen = (
    doc?.querySelector('meta[name="generator"]')?.getAttribute('content') || ''
  ).toLowerCase();
  const server = hdrs['server'] || '';
  const poweredBy = hdrs['x-powered-by'] || '';
  const linkHdr = hdrs['link'] || '';

  // 1. WordPress (works on custom .com/.vn domains)
  if (
    gen.includes('wordpress') ||
    poweredBy.includes('wp engine') ||
    linkHdr.includes('/wp-json/') ||
    Boolean(doc?.querySelector('link[href*="/wp-content/"], script[src*="/wp-includes/"]'))
  ) {
    return { id: 'wordpress', label: 'WordPress' };
  }

  // 2. Shopify (works on custom .com/.vn domains)
  if (
    Boolean(hdrs['x-shopify-stage'] || hdrs['x-shopid']) ||
    host.endsWith('.myshopify.com') ||
    Boolean(doc?.querySelector('script[src*="cdn.shopify.com"], link[href*="cdn.shopify.com"]')) ||
    (doc?.defaultView && 'Shopify' in doc.defaultView)
  ) {
    return { id: 'shopify', label: 'Shopify' };
  }

  // 3. Webflow
  if (
    host.endsWith('.webflow.io') ||
    Boolean(doc?.documentElement?.hasAttribute('data-wf-site')) ||
    Boolean(doc?.querySelector('link[href*="website-files.com"]'))
  ) {
    return { id: 'webflow', label: 'Webflow' };
  }

  // 4. Framer
  if (
    host.endsWith('.framer.website') ||
    host.endsWith('.framer.app') ||
    Boolean(doc?.querySelector('[data-framer-name], link[href*="framerusercontent.com"]'))
  ) {
    return { id: 'framer', label: 'Framer' };
  }

  // 5. Wix
  if (
    Boolean(hdrs['x-wix-request-id']) ||
    gen.includes('wix') ||
    host.endsWith('.wixsite.com') ||
    Boolean(doc?.querySelector('script[src*="wixstatic.com"]'))
  ) {
    return { id: 'wix', label: 'Wix' };
  }

  // 6. Lovable
  if (host.endsWith('.lovable.app') || host.endsWith('.lovableproject.com')) {
    return { id: 'lovable', label: 'Lovable' };
  }

  // 7. Vercel / Netlify (works on custom .com/.vn domains via response headers!)
  if (host.endsWith('.vercel.app') || Boolean(hdrs['x-vercel-id']) || server.includes('vercel')) {
    return { id: 'vercel', label: 'Vercel' };
  }
  if (
    host.endsWith('.netlify.app') ||
    Boolean(hdrs['x-nf-request-id']) ||
    server.includes('netlify')
  ) {
    return { id: 'vercel', label: 'Netlify' };
  }

  // 8. GitHub Pages
  if (
    host.endsWith('.github.io') ||
    Boolean(hdrs['x-github-request-id']) ||
    server.includes('github.com')
  ) {
    return { id: 'github', label: 'GitHub Pages' };
  }

  // 9. Cloudflare Pages / Workers (strict domain match so Cloudflare DNS proxy never false-positives)
  if (host.endsWith('.pages.dev')) {
    return { id: 'cloudflare', label: 'Cloudflare Pages' };
  }
  if (host.endsWith('.workers.dev')) {
    return { id: 'cloudflare', label: 'Cloudflare Workers' };
  }

  return null;
}

/**
 * Runs instant DOM/hostname detection first, then probes same-origin HEAD headers (~100ms)
 * to identify Vercel, Netlify, WordPress, Shopify, Wix, and GitHub Pages on custom domains.
 */
export async function detectSiteHostPlatformAsync(): Promise<DetectedHostResult | null> {
  const instant = detectSiteHostPlatform({
    hostname: window.location.hostname,
    doc: document,
  });
  if (instant) return instant;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    const res = await fetch(window.location.href, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });
    return detectSiteHostPlatform({
      hostname: window.location.hostname,
      doc: document,
      headers,
    });
  } catch {
    return null;
  }
}

export function HostBrandIcon({
  platform,
  size = 18,
}: {
  platform: HostPlatformId;
  size?: number;
}): ReactNode {
  const s = size;
  switch (platform) {
    case 'github':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" className="shrink-0 text-white">
          <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
        </svg>
      );
    case 'cloudflare':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <path
            d="M16.9 16.5H6.2a3.7 3.7 0 0 1-.4-7.38 5.2 5.2 0 0 1 10-1.1 3.4 3.4 0 0 1 2.9 1.65 3.1 3.1 0 0 1 1.9 2.88c0 2.18-1.66 3.95-3.7 3.95Z"
            fill="#F38020"
          />
          <path
            d="M18.6 16.5h2.3a1.9 1.9 0 0 0 .2-3.78 2.6 2.6 0 0 0-4.6-.9c1.3.4 2.1 1.6 2.1 3.03v1.65Z"
            fill="#FAAE40"
          />
        </svg>
      );
    case 'vercel':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <path d="M12 4L21.5 20H2.5L12 4Z" fill="#FFFFFF" />
        </svg>
      );
    case 'wordpress':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <circle cx="12" cy="12" r="10" fill="#3858E9" />
          <path
            d="M6.2 8.5h2.1l2.2 6.8 1.5-4.6-.9-2.2h2.2l2.1 6.8 1.8-5.5c.2-.6.1-1.3-.3-1.8h1.5c.5.8.6 1.9.2 3.1l-2.3 6.9h-1.8l-2-6.1-2 6.1H8.7L6.2 8.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'shopify':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <path d="M17.8 6.4c-.02-.14-.14-.22-.26-.22-.12 0-2.1-.14-2.1-.14s-1.4-1.38-1.56-1.54c-.16-.16-.46-.1-.58-.06l-.8.25c-.48-1.36-1.32-2.6-2.8-2.6h-.12C9.14 1.54 8.56 1.3 8.08 1.3c-1.88 0-2.78 2.34-3.06 3.54l-2.1.65c-.66.2-.68.22-.76.84L.5 19.2 14.3 21.8l7.2-1.6-3.7-13.8Z" fill="#95BF47" />
          <path d="M14.3 21.8l7.2-1.6-3.7-13.8c-.02-.14-.14-.22-.26-.22l-3.24-.22v15.84Z" fill="#5E8E3E" />
          <path d="M11.6 9.8l-.6 1.9s-.56-.3-1.24-.3c-1 0-1.06.62-1.06.78 0 .86 2.24 1.18 2.24 3.2 0 1.58-1 2.6-2.36 2.6-1.62 0-2.46-1.02-2.46-1.02l.44-1.44s.86.74 1.58.74c.48 0 .68-.38.68-.66 0-1.12-1.84-1.18-1.84-3.02 0-1.54 1.1-3.04 3.34-3.04.86 0 1.28.26 1.28.26Z" fill="#FFFFFF" />
        </svg>
      );
    case 'framer':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <path d="M5 3h14v6.5h-7L5 3Z" fill="#67E8F9" />
          <path d="M5 9.5h7l7 6.5H5V9.5Z" fill="#0099FF" />
          <path d="M5 16h7v6l-7-6Z" fill="#0055FF" />
        </svg>
      );
    case 'webflow':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#146EF5" />
          <path d="M17.8 8.2l-2.3 7.6h-2.1l-1-4.1-1.3 4.1H9L6.5 8.2h2.1l1.2 4.7 1.4-4.7h2l1.1 4.7 1.4-4.7h2.1Z" fill="#FFFFFF" />
        </svg>
      );
    case 'wix':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <rect x="2" y="4" width="20" height="16" rx="4" fill="#FFFFFF" />
          <path d="M4.8 9h1.6l1.1 4.2L8.6 9h1.4l1.1 4.2L12.2 9h1.6l-1.9 6.2h-1.4L9.3 11l-1.2 4.2H6.7L4.8 9Zm9.8 0h1.5v6.2h-1.5V9Zm2.5 0h1.7l1.1 2 1.1-2h1.6l-1.9 3.1 2 3.1H21l-1.1-2-1.2 2h-1.6l2-3.1L17.1 9Z" fill="#09090B" />
        </svg>
      );
    case 'lovable':
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" className="shrink-0">
          <defs>
            <linearGradient id="lpLovableGrad" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF6B4A" />
              <stop offset="0.5" stopColor="#FF3D8B" />
              <stop offset="1" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          <path
            d="M12 20.5s-7.5-4.7-7.5-10.2C4.5 7.2 6.8 5 9.6 5c1.5 0 2.8.8 3.4 2 .6-1.2 1.9-2 3.4-2 2.8 0 5.1 2.2 5.1 5.3 0 5.5-7.5 10.2-9.5 10.2Z"
            fill="url(#lpLovableGrad)"
          />
        </svg>
      );
    case 'custom':
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#d4d4d8]">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
  }
}
