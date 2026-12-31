// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  detectSiteHostPlatform,
  getHostDashboardUrl,
  getOrderedHostPlatforms,
  injectLiveScriptIntoHtml,
  isMatchingHostDashboard,
} from '../src/sidepanel/components/HostBrandIcon';

describe('Website Host Auto-Detector & Direct Dashboard Deep-Links', () => {
  it('detects Cloudflare Pages & Workers reliably by hostname', () => {
    expect(detectSiteHostPlatform({ hostname: 'trantrongportfolio.pages.dev' })).toEqual({
      id: 'cloudflare',
      label: 'Cloudflare Pages',
    });
    expect(detectSiteHostPlatform({ hostname: 'lensp-playground.trantrong.workers.dev' })).toEqual({
      id: 'cloudflare',
      label: 'Cloudflare Workers',
    });
  });

  it('prioritizes WordPress and Shopify over Cloudflare DNS proxy on custom .com/.vn domains', () => {
    document.head.innerHTML = `<meta name="generator" content="WordPress 6.7" />`;
    expect(
      detectSiteHostPlatform({
        hostname: 'myblog.vn',
        doc: document,
        headers: { server: 'cloudflare', 'cf-ray': '12345' },
      }),
    ).toEqual({ id: 'wordpress', label: 'WordPress' });

    document.head.innerHTML = `<script src="https://cdn.shopify.com/s/files/app.js"></script>`;
    expect(
      detectSiteHostPlatform({
        hostname: 'myshop.com',
        doc: document,
        headers: { server: 'cloudflare', 'x-shopify-stage': 'production' },
      }),
    ).toEqual({ id: 'shopify', label: 'Shopify' });
  });

  it('detects Vercel, Netlify, Webflow, Framer, Wix, Lovable, and GitHub Pages accurately', () => {
    document.head.innerHTML = '';
    expect(
      detectSiteHostPlatform({
        hostname: 'acme.com',
        doc: document,
        headers: { 'x-vercel-id': 'sin1::abc' },
      }),
    ).toEqual({ id: 'vercel', label: 'Vercel' });

    expect(
      detectSiteHostPlatform({
        hostname: 'acme.com',
        doc: document,
        headers: { 'x-nf-request-id': '01JABC' },
      }),
    ).toEqual({ id: 'vercel', label: 'Netlify' });

    expect(detectSiteHostPlatform({ hostname: 'studio.framer.website', doc: document })).toEqual({
      id: 'framer',
      label: 'Framer',
    });
    expect(detectSiteHostPlatform({ hostname: 'agency.webflow.io', doc: document })).toEqual({
      id: 'webflow',
      label: 'Webflow',
    });
    expect(detectSiteHostPlatform({ hostname: 'app.lovable.app', doc: document })).toEqual({
      id: 'lovable',
      label: 'Lovable',
    });
    expect(detectSiteHostPlatform({ hostname: 'user.github.io', doc: document })).toEqual({
      id: 'github',
      label: 'GitHub Pages',
    });
  });

  it('returns null for unknown private VPS so LensP shows the brand picker cleanly', () => {
    document.head.innerHTML = '';
    expect(
      detectSiteHostPlatform({
        hostname: 'private-company.vn',
        doc: document,
        headers: { server: 'nginx' },
      }),
    ).toBeNull();
  });

  it('builds direct dashboard deep-links for WordPress, Shopify, Cloudflare, Framer, Webflow, Wix, Lovable', () => {
    expect(getHostDashboardUrl('wordpress', 'myblog.vn')).toBe(
      'https://myblog.vn/wp-admin/plugin-install.php?s=wpcode&tab=search&type=term',
    );
    expect(getHostDashboardUrl('shopify', 'myshop.com')).toBe('https://myshop.com/admin/themes');
    expect(getHostDashboardUrl('cloudflare', 'trantrongportfolio.pages.dev')).toBe(
      'https://dash.cloudflare.com/?to=/:account/workers-and-pages',
    );
    expect(getHostDashboardUrl('framer', 'a.framer.website')).toBe('https://framer.com/projects');
    expect(getHostDashboardUrl('webflow', 'a.webflow.io')).toBe('https://webflow.com/dashboard');
    expect(getHostDashboardUrl('wix', 'a.wixsite.com')).toBe('https://manage.wix.com/dashboard/');
    expect(getHostDashboardUrl('lovable', 'a.lovable.app')).toBe('https://lovable.dev/dashboard');
  });

  it('matches host dashboard URLs accurately for the cross-tab Setup Co-Pilot card', () => {
    expect(
      isMatchingHostDashboard(
        'cloudflare',
        'https://dash.cloudflare.com/0aaead3/workers-and-pages',
        'trantrongportfolio.pages.dev',
      ),
    ).toBe(true);
    expect(
      isMatchingHostDashboard('cloudflare', 'https://www.youtube.com/', 'trantrongportfolio.pages.dev'),
    ).toBe(false);
    expect(
      isMatchingHostDashboard('shopify', 'https://admin.shopify.com/store/demo/themes', 'demo.com'),
    ).toBe(true);
    expect(
      isMatchingHostDashboard('wordpress', 'https://myblog.vn/wp-admin/plugins.php', 'myblog.vn'),
    ).toBe(true);
    expect(
      isMatchingHostDashboard('framer', 'https://framer.com/projects/123', 'a.framer.website'),
    ).toBe(true);
    expect(
      isMatchingHostDashboard('webflow', 'https://webflow.com/dashboard/sites/abc', 'a.webflow.io'),
    ).toBe(true);
  });

  it('injects the 1-line Live Cloud script into <head> cleanly without duplicating', () => {
    const html = `<!doctype html><html><head><title>Demo</title></head><body>Hi</body></html>`;
    const tag = `<script src="https://lensp-live.trantrong.workers.dev/s/lp_123456abcdef.js" defer></script>`;
    const once = injectLiveScriptIntoHtml(html, tag);
    expect(once).toContain(`<head>\n${tag}`);
    const twice = injectLiveScriptIntoHtml(once, tag);
    expect(twice).toBe(once);
  });

  it('always places the detected (suggested) platform first at top-left in the host picker', () => {
    const cf = getOrderedHostPlatforms('cloudflare', false);
    expect(cf.length).toBe(6);
    expect(cf[0].id).toBe('cloudflare');
    expect(cf[1].id).toBe('github');

    // Secondary platform (e.g. Webflow) is also promoted to slot #0 without needing "Show more"
    const wf = getOrderedHostPlatforms('webflow', false);
    expect(wf.length).toBe(6);
    expect(wf[0].id).toBe('webflow');

    // Expanded view shows all 10 platforms with detected host at slot #0
    const all = getOrderedHostPlatforms('lovable', true);
    expect(all.length).toBe(10);
    expect(all[0].id).toBe('lovable');

    // Without detection, natural default order is preserved
    const none = getOrderedHostPlatforms(null, false);
    expect(none[0].id).toBe('github');
  });
});
