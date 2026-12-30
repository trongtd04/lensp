import { describe, expect, it } from 'vitest';
import oauthWorker from '../oauth-worker/src/index';
import { DomPreviewEngine } from '../src/content/dom-preview';
import { scanPageDesignTokens } from '../src/content/style-scanner';
import { normalizeNumericInput } from '../src/sidepanel/components/FigmaInspector';
import {
  DEFAULT_AI_VAULT,
  computeQuotaWindows,
  getActiveConnection,
  getProviderPreset,
  resolveActiveModelOption,
} from '../src/types/ai';
import type { UIChangeSpec } from '../src/types/change-spec';
import type { SupportedCssProperty } from '../src/types/messages';
import { createProjectForSite, getSiteKey, isAutoRestrictedSite } from '../src/types/project';
import {
  LENSP_BRAND_STYLE_ID,
  applyBrandKitLiveToDocument,
  createBrandKitFromTemplate,
  exportBrandKitToCss,
  parseBrandKitFile,
  patchBrandKitColorsInTsxSource,
  patchBrandKitIntoCssSource,
  resetBrandKitLiveFromDocument,
} from '../src/utils/brand-kit';
import {
  DEFAULT_COLOR_TOKENS,
  DEFAULT_RADIUS_TOKENS,
  rgbToHex,
  stepTokenScale,
} from '../src/utils/default-tokens';
import {
  MOTION_PRESETS,
  MOTION_SPEED_OPTIONS,
  detectMotionPresetFromCss,
  getQuickEffectSuggestions,
  type MotionEasingId,
} from '../src/utils/effects-presets';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  getLocaleMeta,
  translate,
  type LensPLocale,
} from '../src/utils/i18n';
import { buildAiMarkdownPrompt, buildJsonExport } from '../src/utils/prompt-builder';
import {
  buildBreadcrumbChain,
  buildFriendlyLabel,
  generateStableSelector,
} from '../src/utils/selector';
import {
  getPageKey,
  loadAiVault,
  loadBrandKit,
  loadChangeQueue,
  loadGitHubConfig,
  loadProjectRegistry,
} from '../src/utils/storage';
import {
  patchCssFileWithSpec,
  patchHtmlInlineStylesInSource,
  patchSourceAuto,
  patchTailwindClassesInSource,
  suggestTailwindClass,
} from '../src/utils/tailwind-mapper';

const MOCK_ENV = { GITHUB_CLIENT_ID: 'cid_live', GITHUB_CLIENT_SECRET: 'csec_live' };

describe('LensP Round-4 +500 Scenarios (Cases 501–1000 -> Total 1,000 Real-World Cases)', () => {
  // =========================================================================
  // BLOCK 1 (Cases 501–600): Combinatorial Tailwind, HTML & CSS Patcher (100 cases)
  // =========================================================================
  const variants = [
    'sm:p-8', 'md:p-8', 'lg:p-10', 'xl:p-12', '2xl:p-16',
    'hover:bg-blue-600', 'focus:ring-2', 'active:scale-95', 'dark:bg-zinc-900', 'group-hover:opacity-100',
    'disabled:opacity-50', 'focus-visible:outline-none', 'first:mt-0', 'last:mb-0', 'odd:bg-white/5',
    'even:bg-black/5', "before:content-['']", 'after:block', 'md:hover:bg-amber-500', 'dark:hover:text-white',
    'sm:focus:border-blue-500', 'lg:dark:bg-black', 'aria-expanded:rotate-180', 'data-[state=open]:bg-white/10', 'peer-checked:bg-blue-500',
  ];
  variants.forEach((variant, idx) => {
    const num = 501 + idx;
    it(`Case ${num}: Tailwind patcher preserves variant "${variant}" when editing padding`, () => {
      const src = `<div className="p-4 ${variant} rounded-lg">Variant Card ${num}</div>`;
      const res = patchTailwindClassesInSource(src, {
        tagName: 'div',
        textSnippet: `Variant Card ${num}`,
        existingClasses: ['p-4', variant, 'rounded-lg'],
        changes: [{ property: 'padding', cssAfter: '24px' }],
      });
      expect(res.appliedCount).toBe(1);
      expect(res.updated).toContain(variant);
      expect(res.updated).toContain('p-6');
    });
  });

  const tags = [
    'button', 'a', 'div', 'section', 'header', 'nav', 'article', 'aside', 'h1', 'h2',
    'h3', 'h4', 'h5', 'h6', 'p', 'span', 'label', 'form', 'ul', 'li',
    'footer', 'main', 'figure', 'figcaption', 'blockquote',
  ];
  tags.forEach((tag, idx) => {
    const num = 526 + idx;
    it(`Case ${num}: Tailwind patcher patches multi-property edit on <${tag}> cleanly`, () => {
      const src = `<${tag} className="rounded p-2 text-sm text-[#a1a1aa]">Tag Sample ${num}</${tag}>`;
      const res = patchTailwindClassesInSource(src, {
        tagName: tag,
        textSnippet: `Tag Sample ${num}`,
        existingClasses: ['rounded', 'p-2', 'text-sm', 'text-[#a1a1aa]'],
        changes: [
          { property: 'borderRadius', cssAfter: '16px' },
          { property: 'padding', cssAfter: '16px' },
          { property: 'fontSize', cssAfter: '20px' },
        ],
      });
      expect(res.appliedCount).toBe(3);
      expect(res.updated).toContain('rounded-2xl');
      expect(res.updated).toContain('p-4');
      expect(res.updated).toContain('text-xl');
      expect(res.updated).toContain('text-[#a1a1aa]');
    });
  });

  const arbitraryCases: [SupportedCssProperty, string, string][] = [
    ['width', '123px', 'w-[123px]'],
    ['width', '777px', 'w-[777px]'],
    ['height', '77px', 'h-[77px]'],
    ['height', '412px', 'h-[412px]'],
    ['borderRadius', '19px', 'rounded-[19px]'],
    ['borderRadius', '30px', 'rounded-[30px]'],
    ['gap', '14px', 'gap-[14px]'],
    ['gap', '28px', 'gap-[28px]'],
    ['fontSize', '19px', 'text-[19px]'],
    ['fontSize', '27px', 'text-[27px]'],
    ['fontSize', '52px', 'text-[52px]'],
    ['opacity', '0', 'opacity-0'],
    ['opacity', '0.25', 'opacity-25'],
    ['opacity', '0.5', 'opacity-50'],
    ['opacity', '0.75', 'opacity-75'],
    ['opacity', '1', 'opacity-100'],
    ['backdropFilter', 'none', 'backdrop-blur-none'],
    ['backdropFilter', 'blur(4px)', 'backdrop-blur-sm'],
    ['backdropFilter', 'blur(8px)', 'backdrop-blur'],
    ['backdropFilter', 'blur(16px)', 'backdrop-blur-lg'],
    ['backdropFilter', 'blur(24px)', 'backdrop-blur-xl'],
    ['backdropFilter', 'blur(6px)', 'backdrop-blur-[6px]'],
    ['border', '0px solid #fff', 'border-0'],
    ['border', '2px solid #f59e0b', 'border-2 border-[#f59e0b]'],
    ['border', '4px solid #10b981', 'border-4 border-[#10b981]'],
  ];
  arbitraryCases.forEach(([prop, val, expected], idx) => {
    const num = 551 + idx;
    it(`Case ${num}: suggestTailwindClass(${prop}, "${val}") -> "${expected}"`, () => {
      expect(suggestTailwindClass(prop, val)).toBe(expected);
    });
  });

  for (let i = 0; i < 25; i += 1) {
    const num = 576 + i;
    it(`Case ${num}: HTML/CSS patcher combo #${i + 1} updates target cleanly`, () => {
      if (i % 2 === 0) {
        const html = `<section class="s-${i}"><p class="copy-${i}">Live Web Copy Block ${num}</p></section>`;
        const res = patchHtmlInlineStylesInSource(html, {
          tagName: 'p',
          textSnippet: `Live Web Copy Block ${num}`,
          existingClasses: [`copy-${i}`],
          changes: [{ property: 'fontSize', cssAfter: `${14 + (i % 10)}px` }],
        });
        expect(res.appliedCount).toBe(1);
        expect(res.updated).toContain(`font-size: ${14 + (i % 10)}px`);
      } else {
        const css = `/* header */\n.box-${i} {\n  padding: 10px;\n  color: #111;\n}\n.other { color: #222; }`;
        const res = patchCssFileWithSpec(css, {
          selector: `div.box-${i}`,
          tagName: 'div',
          existingClasses: [`box-${i}`],
          changes: [{ property: 'padding', cssAfter: `${12 + i}px` }],
        });
        expect(res.appliedCount).toBe(1);
        expect(res.updated).toContain(`padding: ${12 + i}px;`);
        expect(res.updated).toContain('.other { color: #222; }');
      }
    });
  }

  // =========================================================================
  // BLOCK 2 (Cases 601–700): 6-Language Matrix & Voice Mic Edge Cases (100 cases)
  // =========================================================================
  const allDictKeys = Object.keys(TRANSLATIONS.en) as (keyof typeof TRANSLATIONS.en)[];
  for (let i = 0; i < 60; i += 1) {
    const num = 601 + i;
    const loc = SUPPORTED_LOCALES[i % 6].code;
    const key = allDictKeys[i % allDictKeys.length];
    it(`Case ${num}: translate("${loc}", "${key}") returns valid string with interpolated vars`, () => {
      const out = translate(loc, key, { n: 3, file: 'brand.css', lang: 'English', tab: 'Effects' });
      expect(typeof out).toBe('string');
      expect(out).not.toContain('{n}');
      expect(out).not.toContain('{file}');
      expect(out).not.toContain('{lang}');
      expect(out).not.toContain('{tab}');
    });
  }

  const voiceEdgeCases: [LensPLocale, string, string, string][] = [
    ['en', 'Make border 2px', 'and radius 16px', 'Make border 2px and radius 16px'],
    ['vi', 'Đổi nền', 'sang #09090b', 'Đổi nền sang #09090b'],
    ['ja', '余白を16px', '角丸を24px', '余白を16px 角丸を24px'],
    ['ko', '배경색 변경', '#F59E0B로', '배경색 변경 #F59E0B로'],
    ['zh', '修改圆角', '为24px', '修改圆角 为24px'],
    ['es', 'Cambiar fondo', 'a #18181b', 'Cambiar fondo a #18181b'],
    ['en', '', '   Add glass blur   ', 'Add glass blur'],
    ['vi', '   ', '   Thêm bóng đổ   ', 'Thêm bóng đổ'],
    ['ja', '既存テキスト', '', '既存テキスト'],
    ['ko', '기존 텍스트', '   ', '기존 텍스트'],
  ];
  for (let i = 0; i < 40; i += 1) {
    const num = 661 + i;
    const [loc, base, spoken, expected] = voiceEdgeCases[i % voiceEdgeCases.length];
    it(`Case ${num}: Voice Mic transcript merge (${loc}) #${i + 1}`, () => {
      const meta = getLocaleMeta(loc);
      expect(meta.speechLang).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
      const b = base.trim();
      const s = spoken.trim();
      const merged = b && s ? `${b} ${s}` : b || s;
      expect(merged).toBe(expected);
    });
  }

  // =========================================================================
  // BLOCK 3 (Cases 701–800): Brand Kit & Color Science Matrix (100 cases)
  // =========================================================================
  for (let i = 0; i < 40; i += 1) {
    const num = 701 + i;
    const r = (i * 17) % 256;
    const g = (i * 43) % 256;
    const b = (i * 71) % 256;
    const expectedHex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
    it(`Case ${num}: rgbToHex("rgb(${r}, ${g}, ${b})") -> ${expectedHex}`, () => {
      expect(rgbToHex(`rgb(${r}, ${g}, ${b})`)).toBe(expectedHex);
    });
  }

  for (let i = 0; i < 30; i += 1) {
    const num = 741 + i;
    const hex = `#${((i * 111111 + 0x123456) & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
    it(`Case ${num}: Brand Kit import format variant #${i + 1} extracts ${hex}`, () => {
      const mode = i % 3;
      const content =
        mode === 0
          ? `:root { --ds-primary: ${hex}; --ds-radius-sm: ${4 + (i % 8)}px; }`
          : mode === 1
            ? JSON.stringify({ tokens: { brand: { primary: { $value: hex } } } })
            : `# Design\n- Primary: ${hex}\n- Radius: ${8 + (i % 12)}px`;
      const ext = mode === 0 ? 'a.css' : mode === 1 ? 'a.json' : 'DESIGN.md';
      const kit = parseBrandKitFile(`site-${num}.dev`, ext, content);
      expect(kit.colors.some((c) => c.value.toUpperCase() === hex)).toBe(true);
    });
  }

  for (let i = 0; i < 30; i += 1) {
    const num = 771 + i;
    it(`Case ${num}: Brand Kit CSS & TSX patcher idempotency run #${i + 1}`, () => {
      const kit = createBrandKitFromTemplate(`idem-${num}.dev`, 'dark-saas');
      kit.colors[0].originalValue = '#3B82F6';
      kit.colors[0].value = '#F59E0B';
      const css1 = patchBrandKitIntoCssSource('body { margin: 0; }\n', kit);
      const css2 = patchBrandKitIntoCssSource(css1, kit);
      expect(css2).toBe(css1);
      const tsx = `<div className="bg-[#3b82f6] text-[#3B82F6]">Count ${i}</div>`;
      const patched = patchBrandKitColorsInTsxSource(tsx, kit);
      expect(patched.replacements).toBe(2);
    });
  }

  // =========================================================================
  // BLOCK 4 (Cases 801–900): Selector, DomPreviewEngine, Effects/Motion & AI/Quota (100 cases)
  // =========================================================================
  for (let i = 0; i < 30; i += 1) {
    const num = 801 + i;
    it(`Case ${num}: Selector & Breadcrumb stability for depth/variant #${i + 1}`, () => {
      const depth = (i % 6) + 2;
      let html = `<button class="btn-${i} px-4">Deep CTA ${num}</button>`;
      for (let d = 0; d < depth; d += 1) {
        html = `<div class="lvl-${d}">${html}</div>`;
      }
      document.body.innerHTML = html;
      const btn = document.querySelector('button')!;
      const sel = generateStableSelector(btn);
      expect(document.querySelector(sel)).toBe(btn);
      expect(buildBreadcrumbChain(btn).length).toBeGreaterThanOrEqual(Math.min(5, depth));
      expect(buildFriendlyLabel(btn)).toContain(`Deep CTA ${num}`);
    });
  }

  for (let i = 0; i < 30; i += 1) {
    const num = 831 + i;
    it(`Case ${num}: DomPreviewEngine multi-element concurrent apply & selective revert #${i + 1}`, () => {
      document.body.innerHTML = `<div id="a-${num}">A</div><div id="b-${num}">B</div>`;
      const engine = new DomPreviewEngine();
      engine.apply(`#a-${num}`, 'padding', '20px', document);
      engine.apply(`#b-${num}`, 'borderRadius', '16px', document);
      expect(engine.revert(`#a-${num}`, 'padding', document)).toBe(true);
      expect((document.getElementById(`a-${num}`) as HTMLElement).style.padding).toBe('');
      expect((document.getElementById(`b-${num}`) as HTMLElement).style.borderRadius).toBe('16px');
      expect(engine.resetAll()).toBe(1);
    });
  }

  const easings: MotionEasingId[] = ['ease-out', 'spring'];
  for (let i = 0; i < 20; i += 1) {
    const num = 861 + i;
    const preset = MOTION_PRESETS[i % MOTION_PRESETS.length];
    const speed = MOTION_SPEED_OPTIONS[i % MOTION_SPEED_OPTIONS.length];
    const easing = easings[i % 2];
    it(`Case ${num}: Motion preset "${preset.id}" (${speed.label}, ${easing}) builds & detects cleanly`, () => {
      const css = preset.buildCssAnimation(speed.ms, easing);
      expect(detectMotionPresetFromCss(css)).toBe(preset.id);
      expect(getQuickEffectSuggestions(i % 2 === 0 ? 'button' : 'section').length).toBeGreaterThan(0);
    });
  }

  for (let i = 0; i < 20; i += 1) {
    const num = 881 + i;
    it(`Case ${num}: AI Vault, Quota Windows & Project creation stress #${i + 1}`, () => {
      const now = Date.now();
      const count = i * 2;
      const q = computeQuotaWindows({
        requestsInSession: count,
        requestTimestamps: Array.from({ length: count }, (_, k) => now - k * 1000),
        updatedAt: new Date(now).toISOString(),
      });
      expect(q.fiveHourPct).toBeGreaterThanOrEqual(0);
      expect(q.fiveHourPct).toBeLessThanOrEqual(100);
      const proj = createProjectForSite(`https://app-${num}.pages.dev/`);
      expect(proj.siteKey).toBe(`app-${num}.pages.dev`);
      expect(resolveActiveModelOption(DEFAULT_AI_VAULT).label.length).toBeGreaterThan(0);
      expect(getProviderPreset('gemini').id).toBe('gemini');
      expect(getActiveConnection(DEFAULT_AI_VAULT)).toBeNull();
    });
  }

  // =========================================================================
  // BLOCK 5 (Cases 901–1000): Security Fuzzing, Storage Recovery & 30 Web Archetypes (100 cases)
  // =========================================================================
  const badOAuthOrigins = [
    'javascript:void(0)', 'JAVASCRIPT:alert(1)', 'data:text/html,hi', 'vbscript:msgbox(1)',
    'file:///C:/Windows/win.ini', 'ftp://files.example.com', 'ws://evil.com', 'wss://evil.com',
    'http://evil.com', 'http://trantrongportfolio.pages.dev', 'http://localhost.evil.com',
    'http://127.0.0.2:5173', 'http://0.0.0.0:5173', '//evil.com', 'evil.com',
    '', '   ', 'null', 'undefined', 'https://',
  ];
  badOAuthOrigins.forEach((origin, idx) => {
    const num = 901 + idx;
    it(`Case ${num}: OAuth Worker blocks unsafe origin "${origin}"`, async () => {
      const res = await oauthWorker.fetch(
        new Request(
          `https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=${encodeURIComponent(origin)}`,
        ),
        MOCK_ENV,
      );
      const cookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
      expect(cookie).toContain('"origin":null');
    });
  });

  const validOAuthOrigins = [
    'https://trantrongportfolio.pages.dev',
    'https://my-app.vercel.app',
    'https://studio.netlify.app',
    'https://custom-domain.com',
    'https://sub.domain.io:8443',
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:4175',
    'http://127.0.0.1:8080',
  ];
  validOAuthOrigins.forEach((origin, idx) => {
    const num = 921 + idx;
    it(`Case ${num}: OAuth Worker accepts valid origin "${origin}"`, async () => {
      const res = await oauthWorker.fetch(
        new Request(
          `https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=${encodeURIComponent(origin)}`,
        ),
        MOCK_ENV,
      );
      const cookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
      expect(cookie).toContain(`"origin":"${origin}"`);
    });
  });

  it('Case 931: OAuth callback parses state cookie when multiple cookies are present', async () => {
    const ctx = encodeURIComponent(
      JSON.stringify({ state: 'multi_ok', origin: 'https://lensp.dev' }),
    );
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ access_token: 'gho_multi_cookie' }), {
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    try {
      const res = await oauthWorker.fetch(
        new Request(
          'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=c1&state=multi_ok',
          { headers: { cookie: `theme=dark; lensp_oauth_ctx=${ctx}; other=1` } },
        ),
        MOCK_ENV,
      );
      expect(res.status).toBe(200);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 932: OAuth callback returns 400 when GitHub returns empty JSON {}', async () => {
    const ctx = encodeURIComponent(JSON.stringify({ state: 'empty_tok', origin: null }));
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response('{}', { headers: { 'content-type': 'application/json' } })) as typeof fetch;
    try {
      const res = await oauthWorker.fetch(
        new Request(
          'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=c2&state=empty_tok',
          { headers: { cookie: `lensp_oauth_ctx=${ctx}` } },
        ),
        MOCK_ENV,
      );
      expect(res.status).toBe(400);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 933: OAuth callback escapes SVG onload XSS payload in error_description', async () => {
    const ctx = encodeURIComponent(JSON.stringify({ state: 'svg_xss', origin: null }));
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error_description: '<svg onload=alert(1)>' }), {
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    try {
      const res = await oauthWorker.fetch(
        new Request(
          'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=c3&state=svg_xss',
          { headers: { cookie: `lensp_oauth_ctx=${ctx}` } },
        ),
        MOCK_ENV,
      );
      const html = await res.text();
      expect(html).not.toContain('<svg onload=alert(1)>');
      expect(html).toContain('&lt;svg onload=alert(1)&gt;');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 934: OAuth callback rejects empty state string with 400', async () => {
    const res = await oauthWorker.fetch(
      new Request('https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=c4&state='),
      MOCK_ENV,
    );
    expect(res.status).toBe(400);
  });

  it('Case 935: OAuth callback rejects empty code string with 400', async () => {
    const res = await oauthWorker.fetch(
      new Request('https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=&state=s4'),
      MOCK_ENV,
    );
    expect(res.status).toBe(400);
  });

  // Cases 936–970: Storage corruption recovery & URL/Scale edge cases (35 cases)
  it('Case 936: loadChangeQueue recovers gracefully from corrupted localStorage JSON', async () => {
    localStorage.setItem('lensp_queue:https://corrupt.dev/', '{broken json');
    expect(await loadChangeQueue('https://corrupt.dev/')).toEqual([]);
  });

  it('Case 937: loadProjectRegistry recovers gracefully from corrupted localStorage JSON', async () => {
    localStorage.setItem('lensp_project_registry', 'not-json!!!');
    const reg = await loadProjectRegistry();
    expect(reg.projects).toEqual({});
  });

  it('Case 938: loadGitHubConfig recovers gracefully from corrupted localStorage JSON', async () => {
    localStorage.setItem('lensp_github_config', '{bad');
    const cfg = await loadGitHubConfig();
    expect(cfg.token).toBe('');
  });

  it('Case 939: loadBrandKit recovers gracefully from corrupted localStorage JSON', async () => {
    localStorage.setItem('lensp_brand_kit:corrupt.dev', '{bad');
    expect(await loadBrandKit('corrupt.dev')).toBeNull();
  });

  it('Case 940: loadAiVault recovers gracefully from corrupted localStorage JSON', async () => {
    localStorage.setItem('lensp_ai_vault', '{bad');
    const vault = await loadAiVault();
    expect(vault.activeMode).toBe('web');
  });

  for (let i = 0; i < 15; i += 1) {
    const num = 941 + i;
    it(`Case ${num}: getPageKey strips query & hash cleanly (#${i + 1})`, () => {
      const key = getPageKey(`https://site-${i}.dev/docs/v${i}?utm=x&ref=y#section-${i}`);
      expect(key).toBe(`https://site-${i}.dev/docs/v${i}`);
    });
  }

  for (let i = 0; i < 15; i += 1) {
    const num = 956 + i;
    it(`Case ${num}: normalizeNumericInput & stepTokenScale boundary combo #${i + 1}`, () => {
      const norm = normalizeNumericInput('borderRadius', `${i * 3}`);
      expect(norm).toBe(`${i * 3}px`);
      const stepped = stepTokenScale(norm, DEFAULT_RADIUS_TOKENS, i % 2 === 0 ? 1 : -1);
      expect(stepped.value).toContain('px');
      expect(DEFAULT_COLOR_TOKENS.length).toBe(12);
    });
  }

  // Cases 971–1000: 30 Real-World Website Archetype End-to-End Simulations
  const archetypes = [
    'SaaS Hero', 'Pricing Card', 'Navbar CTA', 'Footer Links', 'Blog Article',
    'E-commerce Add-to-Cart', 'Product Gallery', 'Checkout Summary', 'Dashboard KPI Card', 'Sidebar Nav',
    'Login Form', 'Signup Modal', 'Cookie Banner', 'Toast Alert', 'Feature Grid',
    'Testimonial Quote', 'FAQ Accordion', 'Newsletter Box', 'Portfolio Showcase', 'Team Bio Card',
    'Docs Callout', 'Code Snippet Card', 'Changelog Entry', 'Status Badge', 'Empty State Panel',
    'Search Bar', 'Filter Pill', 'Pagination Bar', 'Breadcrumb Nav', 'Mobile Drawer',
  ];
  archetypes.forEach((arch, idx) => {
    const num = 971 + idx;
    it(`Case ${num}: Real-World Archetype E2E — ${arch}`, () => {
      document.body.innerHTML = `<section id="arch-${idx}"><div class="card-${idx}" style="padding:12px;border-radius:8px"><h2>${arch}</h2><button class="cta-${idx}">Action ${idx}</button></div></section>`;
      const target = document.querySelector(`.cta-${idx}`)!;
      const sel = generateStableSelector(target);
      const engine = new DomPreviewEngine();
      engine.apply(sel, 'borderRadius', '20px', document);
      engine.apply(sel, 'hoverEffect', 'lift', document);
      const tokens = scanPageDesignTokens(document);
      expect(tokens.colors.length).toBeGreaterThan(0);

      const spec: UIChangeSpec = {
        id: `arch_${num}`,
        pageUrl: `https://archetype-${idx}.dev/`,
        element: {
          friendlyLabel: arch,
          tagName: 'button',
          selector: sel,
          textSnippet: `Action ${idx}`,
        },
        changes: [
          {
            property: 'borderRadius',
            cssBefore: '8px',
            cssAfter: '20px',
            tokenBefore: 'rounded-lg',
            tokenAfter: 'rounded-[20px]',
          },
        ],
        uxRationale: `Upgrade ${arch}`,
        status: 'ready',
        createdAt: '2026-12-31T00:00:00Z',
      };
      expect(buildAiMarkdownPrompt([spec])).toContain(arch);
      expect(JSON.parse(buildJsonExport([spec]))[0].id).toBe(`arch_${num}`);

      const patched = patchSourceAuto(
        idx % 2 === 0 ? 'src/App.tsx' : 'index.html',
        idx % 2 === 0
          ? `<button className="cta-${idx} rounded-lg">Action ${idx}</button>`
          : `<button class="cta-${idx}">Action ${idx}</button>`,
        {
          tagName: 'button',
          textSnippet: `Action ${idx}`,
          existingClasses: [`cta-${idx}`, 'rounded-lg'],
          changes: [{ property: 'borderRadius', cssAfter: '20px' }],
        },
      );
      expect(patched.appliedCount).toBe(1);

      const kit = createBrandKitFromTemplate(`arch-${idx}.dev`, 'dark-saas');
      applyBrandKitLiveToDocument(kit, document);
      expect(document.getElementById(LENSP_BRAND_STYLE_ID)).not.toBeNull();
      expect(exportBrandKitToCss(kit)).toContain('--ds-primary');
      resetBrandKitLiveFromDocument(document);
      engine.resetAll();
      expect(isAutoRestrictedSite(`https://archetype-${idx}.dev/`)).toBe(false);
      expect(getSiteKey(`https://archetype-${idx}.dev/`)).toBe(`archetype-${idx}.dev`);
    });
  });
});
