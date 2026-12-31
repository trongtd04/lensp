/**
 * LensP Live Cloud Worker (Cloudflare Workers + KV)
 * Universal 1-line <script> runtime that deploys visual UI, Motion @keyframes,
 * inline text edits, and AI CSS/HTML changes to ANY website worldwide in ~1 second.
 */

export interface Env {
  LENSP_LIVE_KV: KVNamespace;
}

interface SiteMeta {
  siteId: string;
  domain: string;
  writeKeyHash: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

interface TextPatch {
  selector: string;
  text: string;
}

interface HtmlPatch {
  selector: string;
  html: string;
}

interface SitePatchPayload {
  css: string;
  texts: TextPatch[];
  htmls: HtmlPatch[];
  version: number;
  updatedAt: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function randomHex(byteLen: number): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sanitizeCss(raw: string): string {
  return raw.replace(/<\/style/gi, '').slice(0, 120_000);
}

function sanitizeHtml(raw: string): string {
  return raw
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .slice(0, 40_000);
}

function buildRuntimeScript(siteId: string, patch: SitePatchPayload | null): string {
  const safePayload = JSON.stringify({
    siteId,
    css: patch?.css ?? '',
    texts: patch?.texts ?? [],
    htmls: patch?.htmls ?? [],
    version: patch?.version ?? 0,
  }).replace(/<\/script/gi, '<\\/script');

  return `(function(){
  try {
    var P = ${safePayload};
    window.__LENSP_LIVE_SITE_ID__ = P.siteId;
    if (document.documentElement) {
      document.documentElement.setAttribute('data-lensp-live-site', P.siteId);
    }
    if (!P.css && (!P.texts || !P.texts.length) && (!P.htmls || !P.htmls.length)) return;
    function injectCss() {
      if (!P.css) return;
      var id = 'lensp-live-cloud-styles';
      var el = document.getElementById(id);
      if (!el) {
        el = document.createElement('style');
        el.id = id;
        (document.head || document.documentElement).appendChild(el);
      }
      if (el.textContent !== P.css) el.textContent = P.css;
    }
    function applyDomPatches() {
      var pending = 0;
      if (P.texts && P.texts.length) {
        for (var i = 0; i < P.texts.length; i++) {
          var t = P.texts[i];
          try {
            var node = document.querySelector(t.selector);
            if (node) {
              if (node.textContent !== t.text) node.textContent = t.text;
            } else {
              pending++;
            }
          } catch (e) {}
        }
      }
      if (P.htmls && P.htmls.length) {
        for (var j = 0; j < P.htmls.length; j++) {
          var h = P.htmls[j];
          try {
            var el = document.querySelector(h.selector);
            if (el) {
              if (el.getAttribute('data-lensp-html-v') !== String(P.version)) {
                var tpl = document.createElement('template');
                tpl.innerHTML = h.html;
                var frag = tpl.content;
                var bad = frag.querySelectorAll('script,iframe,object,embed,link,meta');
                for (var b = 0; b < bad.length; b++) bad[b].remove();
                el.appendChild(frag);
                el.setAttribute('data-lensp-html-v', String(P.version));
              }
            } else {
              pending++;
            }
          } catch (e) {}
        }
      }
      return pending;
    }
    injectCss();
    function run() {
      injectCss();
      var left = applyDomPatches();
      if (left > 0 && typeof MutationObserver === 'function' && document.documentElement) {
        var mo = new MutationObserver(function() {
          if (applyDomPatches() === 0) mo.disconnect();
        });
        mo.observe(document.documentElement, { childList: true, subtree: true });
        setTimeout(function() { mo.disconnect(); }, 7000);
      }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  } catch (err) {}
})();`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // 1. Public Edge Runtime Script: GET /s/<siteId>.js
    const scriptMatch = path.match(/^\/s\/(lp_[a-f0-9]{12})\.js$/);
    if (request.method === 'GET' && scriptMatch) {
      const siteId = scriptMatch[1];
      const patchRaw = await env.LENSP_LIVE_KV.get(`patch:${siteId}`);
      const patch = patchRaw ? (JSON.parse(patchRaw) as SitePatchPayload) : null;
      const js = buildRuntimeScript(siteId, patch);
      return new Response(js, {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'public, max-age=5, stale-while-revalidate=30',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // 2. Register a new site: POST /api/sites/register
    if (request.method === 'POST' && path === '/api/sites/register') {
      let body: { domain?: string } = {};
      try {
        body = (await request.json()) as { domain?: string };
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400);
      }
      const domain = (body.domain || '').trim().toLowerCase().slice(0, 120);
      if (!domain) {
        return jsonResponse({ ok: false, error: 'Missing domain' }, 400);
      }

      const siteId = `lp_${randomHex(6)}`;
      const writeKey = `lpk_${randomHex(20)}`;
      const writeKeyHash = await sha256Hex(writeKey);
      const now = new Date().toISOString();

      const meta: SiteMeta = {
        siteId,
        domain,
        writeKeyHash,
        createdAt: now,
        updatedAt: now,
        version: 0,
      };
      await env.LENSP_LIVE_KV.put(`site:${siteId}`, JSON.stringify(meta));

      const scriptUrl = `${url.origin}/s/${siteId}.js`;
      return jsonResponse({
        ok: true,
        siteId,
        writeKey,
        scriptUrl,
        scriptTag: `<script src="${scriptUrl}" defer></script>`,
      });
    }

    // 3. Publish live patch: POST /api/sites/<siteId>/publish
    const publishMatch = path.match(/^\/api\/sites\/(lp_[a-f0-9]{12})\/publish$/);
    if (request.method === 'POST' && publishMatch) {
      const siteId = publishMatch[1];
      const auth = request.headers.get('Authorization') || '';
      const writeKey = auth.replace(/^Bearer\s+/i, '').trim();
      if (!writeKey) {
        return jsonResponse({ ok: false, error: 'Missing write key' }, 401);
      }

      const metaRaw = await env.LENSP_LIVE_KV.get(`site:${siteId}`);
      if (!metaRaw) {
        return jsonResponse({ ok: false, error: 'Site not found' }, 404);
      }
      const meta = JSON.parse(metaRaw) as SiteMeta;
      const providedHash = await sha256Hex(writeKey);
      if (providedHash !== meta.writeKeyHash) {
        return jsonResponse({ ok: false, error: 'Invalid write key' }, 403);
      }

      let body: { css?: string; texts?: TextPatch[]; htmls?: HtmlPatch[]; merge?: boolean } = {};
      try {
        body = (await request.json()) as {
          css?: string;
          texts?: TextPatch[];
          htmls?: HtmlPatch[];
          merge?: boolean;
        };
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400);
      }

      const prevRaw = await env.LENSP_LIVE_KV.get(`patch:${siteId}`);
      if (prevRaw) {
        await env.LENSP_LIVE_KV.put(`prev:${siteId}`, prevRaw);
      }
      const prevPatch: SitePatchPayload | null = prevRaw
        ? (JSON.parse(prevRaw) as SitePatchPayload)
        : null;

      const incomingCss = sanitizeCss(body.css || '');
      const incomingTexts = Array.isArray(body.texts)
        ? body.texts
            .filter((t) => t && typeof t.selector === 'string' && typeof t.text === 'string')
            .slice(0, 60)
        : [];
      const incomingHtmls = Array.isArray(body.htmls)
        ? body.htmls
            .filter((h) => h && typeof h.selector === 'string' && typeof h.html === 'string')
            .map((h) => ({ selector: h.selector, html: sanitizeHtml(h.html) }))
            .slice(0, 30)
        : [];

      const shouldMerge = body.merge !== false;
      let mergedCss = incomingCss;
      let mergedTexts = incomingTexts;
      let mergedHtmls = incomingHtmls;

      if (shouldMerge && prevPatch) {
        mergedCss = prevPatch.css
          ? incomingCss
            ? `${prevPatch.css}\n${incomingCss}`
            : prevPatch.css
          : incomingCss;
        const textMap = new Map<string, string>();
        for (const t of prevPatch.texts) textMap.set(t.selector, t.text);
        for (const t of incomingTexts) textMap.set(t.selector, t.text);
        mergedTexts = Array.from(textMap.entries()).map(([selector, text]) => ({ selector, text }));

        const htmlMap = new Map<string, string>();
        for (const h of prevPatch.htmls) htmlMap.set(h.selector, h.html);
        for (const h of incomingHtmls) htmlMap.set(h.selector, h.html);
        mergedHtmls = Array.from(htmlMap.entries()).map(([selector, html]) => ({ selector, html }));
      }

      const nextVersion = (meta.version || 0) + 1;
      const now = new Date().toISOString();
      const nextPatch: SitePatchPayload = {
        css: sanitizeCss(mergedCss),
        texts: mergedTexts,
        htmls: mergedHtmls,
        version: nextVersion,
        updatedAt: now,
      };
      meta.version = nextVersion;
      meta.updatedAt = now;

      await Promise.all([
        env.LENSP_LIVE_KV.put(`patch:${siteId}`, JSON.stringify(nextPatch)),
        env.LENSP_LIVE_KV.put(`site:${siteId}`, JSON.stringify(meta)),
      ]);

      return jsonResponse({ ok: true, version: nextVersion, updatedAt: now });
    }

    // 4. Instant 1-second Ctrl+Z rollback: POST /api/sites/<siteId>/revert
    const revertMatch = path.match(/^\/api\/sites\/(lp_[a-f0-9]{12})\/revert$/);
    if (request.method === 'POST' && revertMatch) {
      const siteId = revertMatch[1];
      const auth = request.headers.get('Authorization') || '';
      const writeKey = auth.replace(/^Bearer\s+/i, '').trim();
      const metaRaw = await env.LENSP_LIVE_KV.get(`site:${siteId}`);
      if (!metaRaw) return jsonResponse({ ok: false, error: 'Site not found' }, 404);
      const meta = JSON.parse(metaRaw) as SiteMeta;
      if ((await sha256Hex(writeKey)) !== meta.writeKeyHash) {
        return jsonResponse({ ok: false, error: 'Invalid write key' }, 403);
      }

      const prevRaw = await env.LENSP_LIVE_KV.get(`prev:${siteId}`);
      if (prevRaw) {
        await env.LENSP_LIVE_KV.put(`patch:${siteId}`, prevRaw);
      } else {
        await env.LENSP_LIVE_KV.delete(`patch:${siteId}`);
      }
      return jsonResponse({ ok: true, reverted: true });
    }

    // 5. Reset all live patches for this site: POST /api/sites/<siteId>/clear
    const clearMatch = path.match(/^\/api\/sites\/(lp_[a-f0-9]{12})\/clear$/);
    if (request.method === 'POST' && clearMatch) {
      const siteId = clearMatch[1];
      const auth = request.headers.get('Authorization') || '';
      const writeKey = auth.replace(/^Bearer\s+/i, '').trim();
      const metaRaw = await env.LENSP_LIVE_KV.get(`site:${siteId}`);
      if (!metaRaw) return jsonResponse({ ok: false, error: 'Site not found' }, 404);
      const meta = JSON.parse(metaRaw) as SiteMeta;
      if ((await sha256Hex(writeKey)) !== meta.writeKeyHash) {
        return jsonResponse({ ok: false, error: 'Invalid write key' }, 403);
      }
      await env.LENSP_LIVE_KV.delete(`patch:${siteId}`);
      await env.LENSP_LIVE_KV.delete(`prev:${siteId}`);
      return jsonResponse({ ok: true, cleared: true });
    }

    if (path === '/health') {
      return jsonResponse({ ok: true, service: 'lensp-live-cloud' });
    }

    return jsonResponse({ ok: false, error: 'Not found' }, 404);
  },
};
