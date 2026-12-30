export interface Env {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
}

const COOKIE_NAME = 'lensp_oauth_ctx';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isAllowedOpenerOrigin(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const isHttps = parsed.protocol === 'https:';
    const isLocal =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (!isHttps && !isLocal) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function htmlPage(title: string, body: string, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers({
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((v, k) => headers.append(k, v));
  }
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:#09090b; color:#f4f4f5; font-family:Inter,system-ui,sans-serif; }
    .card { width:min(420px,92vw); padding:28px; border-radius:16px; border:1px solid rgba(255,255,255,.12); background:#141417; text-align:center; }
    h1 { margin:0 0 8px; font-size:18px; }
    p { margin:0 0 18px; font-size:13px; color:#a1a1aa; line-height:1.5; }
    button { border:0; border-radius:10px; background:#7c3aed; color:#fff; padding:10px 18px; font-size:13px; font-weight:600; cursor:pointer; }
    button:hover { background:#6d28d9; }
    code { display:block; margin:12px 0; padding:10px; border-radius:8px; background:#09090b; color:#d8b4fe; font-size:11px; word-break:break-all; }
  </style>
</head>
<body>
  <div class="card">${body}</div>
</body>
</html>`,
    { status, headers },
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/auth/github') {
      if (!env.GITHUB_CLIENT_ID) {
        return new Response('Missing GITHUB_CLIENT_ID secret', { status: 500 });
      }
      const redirectUri = `${url.origin}/auth/callback`;
      const state = crypto.randomUUID();
      const targetOrigin = isAllowedOpenerOrigin(url.searchParams.get('origin'));
      const ctxPayload = encodeURIComponent(JSON.stringify({ state, origin: targetOrigin }));

      const ghUrl = new URL('https://github.com/login/oauth/authorize');
      ghUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      ghUrl.searchParams.set('redirect_uri', redirectUri);
      ghUrl.searchParams.set('scope', 'repo');
      ghUrl.searchParams.set('state', state);

      const headers = new Headers({
        Location: ghUrl.toString(),
        'Cache-Control': 'no-store',
        'Set-Cookie': `${COOKIE_NAME}=${ctxPayload}; HttpOnly; Secure; SameSite=Lax; Path=/auth/callback; Max-Age=600`,
      });
      return new Response(null, { status: 302, headers });
    }

    if (url.pathname === '/auth/callback') {
      const clearCookieHeaders = {
        'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/auth/callback; Max-Age=0`,
      };
      const code = url.searchParams.get('code');
      const returnedState = url.searchParams.get('state');
      if (!code || !returnedState) {
        return htmlPage(
          'LensP GitHub Login Failed',
          '<h1>Authorization cancelled</h1><p>No authorization code or state was returned by GitHub.</p>',
          400,
          clearCookieHeaders,
        );
      }

      // Verify OAuth state cookie (prevents Login CSRF)
      const cookies = parseCookies(request.headers.get('cookie'));
      let savedCtx: { state?: string; origin?: string | null } | null = null;
      try {
        if (cookies[COOKIE_NAME]) {
          savedCtx = JSON.parse(cookies[COOKIE_NAME]) as { state?: string; origin?: string | null };
        }
      } catch {
        savedCtx = null;
      }

      if (!savedCtx?.state || savedCtx.state !== returnedState) {
        return htmlPage(
          'LensP Security Check Failed',
          '<h1>Invalid OAuth state</h1><p>Please close this tab and try signing in from LensP again.</p>',
          403,
          clearCookieHeaders,
        );
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });

      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
        error_description?: string;
      };

      if (!tokenData.access_token) {
        const safeErr = escapeHtml(
          tokenData.error_description || 'Could not exchange code for token.',
        );
        return htmlPage(
          'LensP GitHub Login Error',
          `<h1>GitHub OAuth Error</h1><p>${safeErr}</p>`,
          400,
          clearCookieHeaders,
        );
      }

      const validatedOrigin = isAllowedOpenerOrigin(savedCtx.origin ?? null);
      const safeTokenJson = JSON.stringify(tokenData.access_token);
      const safeOriginJson = JSON.stringify(validatedOrigin);
      const originNote = validatedOrigin
        ? `Sending your session back to <strong>${escapeHtml(validatedOrigin)}</strong>.`
        : 'Copy your token below and paste it into LensP.';

      return htmlPage(
        'LensP — Connected to GitHub',
        `<h1>Connected to GitHub</h1>
         <p>${originNote}</p>
         <code id="tok"></code>
         <button id="copyBtn">Copy Token</button>
         <script>
           const token = ${safeTokenJson};
           const targetOrigin = ${safeOriginJson};
           document.getElementById('tok').textContent = token.slice(0, 10) + '••••••••••••';
           document.getElementById('copyBtn').onclick = () => navigator.clipboard.writeText(token);
           if (window.opener && targetOrigin) {
             window.opener.postMessage({ type: 'LENSP_GITHUB_OAUTH_TOKEN', token }, targetOrigin);
             setTimeout(() => window.close(), 700);
           }
         </script>`,
        200,
        clearCookieHeaders,
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        service: 'lensp-github-oauth',
        endpoints: ['/auth/github', '/auth/callback'],
      }),
      { headers: { 'content-type': 'application/json' } },
    );
  },
};
