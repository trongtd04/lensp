import { useId, type ReactNode } from 'react';
import cloudflareColorSvg from '@lobehub/icons-static-svg/icons/cloudflare-color.svg?raw';
import githubSvg from '@lobehub/icons-static-svg/icons/github.svg?raw';
import lovableColorSvg from '@lobehub/icons-static-svg/icons/lovable-color.svg?raw';
import vercelSvg from '@lobehub/icons-static-svg/icons/vercel.svg?raw';
import framerSvg from 'simple-icons/icons/framer.svg?raw';
import shopifySvg from 'simple-icons/icons/shopify.svg?raw';
import webflowSvg from 'simple-icons/icons/webflow.svg?raw';
import wixSvg from 'simple-icons/icons/wix.svg?raw';
import wordpressSvg from 'simple-icons/icons/wordpress.svg?raw';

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
 * Orders the host picker list so an auto-detected ("Suggested") platform ALWAYS sits at slot #0 (top-left),
 * even if it is normally tucked under "Show more platforms".
 */
export function getOrderedHostPlatforms(
  detectedHostId: HostPlatformId | null,
  showAll: boolean,
): HostPlatformMeta[] {
  const ordered = [...HOST_PLATFORMS];
  if (detectedHostId) {
    const idx = ordered.findIndex((p) => p.id === detectedHostId);
    if (idx > 0) {
      const [detected] = ordered.splice(idx, 1);
      ordered.unshift(detected);
    }
  }
  if (showAll) return ordered;
  const primaryLimit = HOST_PLATFORMS.filter((p) => p.primary).length;
  return ordered.filter((p) => p.id === detectedHostId || p.primary).slice(0, primaryLimit);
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

interface BrandSvgSpec {
  raw: string;
  /** Official brand hex color on a white background; omit for native multi-color SVGs. */
  color?: string;
}

const HOST_BRAND_SVGS: Partial<Record<HostPlatformId, BrandSvgSpec>> = {
  github: { raw: githubSvg, color: '#181717' },
  cloudflare: { raw: cloudflareColorSvg },
  vercel: { raw: vercelSvg, color: '#000000' },
  wordpress: { raw: wordpressSvg, color: '#21759B' },
  shopify: { raw: shopifySvg, color: '#7AB55C' },
  framer: { raw: framerSvg, color: '#0055FF' },
  webflow: { raw: webflowSvg, color: '#146EF5' },
  wix: { raw: wixSvg, color: '#000000' },
  lovable: { raw: lovableColorSvg },
};

function normalizeBrandSvg(raw: string, uid: string, fillColor?: string): string {
  // Scope internal gradient/clipPath IDs so multiple icons in the same Shadow DOM never collide
  let svg = raw
    .replace(/id="([^"]+)"/g, `id="$1_${uid}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1_${uid})`);

  // Ensure crisp 100% sizing inside the icon container and apply official fill color for monochrome SVGs
  svg = svg.replace(/<svg\b([^>]*)>/i, (_match, attrs: string) => {
    let cleaned = attrs
      .replace(/\swidth="[^"]*"/gi, '')
      .replace(/\sheight="[^"]*"/gi, '');
    if (fillColor) {
      cleaned = cleaned.replace(/\sfill="[^"]*"/gi, '');
      return `<svg${cleaned} width="100%" height="100%" fill="${fillColor}">`;
    }
    return `<svg${cleaned} width="100%" height="100%">`;
  });

  return svg;
}

export function HostBrandIcon({
  platform,
  size = 18,
  tone = 'brand',
}: {
  platform: HostPlatformId;
  size?: number;
  /** 'brand' uses official brand colors (designed for crisp white tiles); 'light' renders white for dark inline buttons. */
  tone?: 'brand' | 'light';
}): ReactNode {
  const uid = useId().replace(/:/g, '');
  const spec = HOST_BRAND_SVGS[platform];

  if (!spec) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={tone === 'light' ? '#FFFFFF' : '#18181B'}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
      >
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    );
  }

  const fillColor = tone === 'light' ? '#FFFFFF' : spec.color;
  const html = normalizeBrandSvg(spec.raw, uid, fillColor);

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center leading-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
