import { describe, expect, it } from 'vitest';
import oauthWorker from '../oauth-worker/src/index';
import { DomPreviewEngine } from '../src/content/dom-preview';
import { scanPageDesignTokens } from '../src/content/style-scanner';
import { normalizeNumericInput } from '../src/sidepanel/components/FigmaInspector';
import type { SupportedCssProperty } from '../src/types/messages';
import { parseBrandKitFile } from '../src/utils/brand-kit';
import {
  DEFAULT_COLOR_TOKENS,
  DEFAULT_RADIUS_TOKENS,
  DEFAULT_SPACING_TOKENS,
  DEFAULT_TYPOGRAPHY_TOKENS,
  extractFirstPx,
  matchTokenLabel,
  rgbToHex,
  stepTokenScale,
} from '../src/utils/default-tokens';
import { TRANSLATIONS, type LensPLocale } from '../src/utils/i18n';
import { buildAiMarkdownPrompt, buildJsonExport } from '../src/utils/prompt-builder';
import { generateStableSelector } from '../src/utils/selector';
import {
  patchCssFileWithSpec,
  patchHtmlInlineStylesInSource,
  patchTailwindClassesInSource,
  suggestTailwindClass,
} from '../src/utils/tailwind-mapper';

describe('LensP Round-3 +200 Unique Scenarios (Cases 301–500)', () => {
  // =========================================================================
  // GROUP 1 (Cases 301–340): FigmaInspector normalizeNumericInput (40 cases)
  // =========================================================================
  const numericNormCases: [number, SupportedCssProperty, string, string][] = [
    [301, 'width', '200', '200px'],
    [302, 'width', '200px', '200px'],
    [303, 'width', '  320PX  ', '320px'],
    [304, 'width', '-50', '0px'],
    [305, 'width', '-12px', '0px'],
    [306, 'width', '0', '0px'],
    [307, 'width', '120.5', '120.5px'],
    [308, 'width', '100%', '100%'],
    [309, 'width', 'auto', 'auto'],
    [310, 'width', '', ''],
    [311, 'height', '48', '48px'],
    [312, 'height', '-10', '0px'],
    [313, 'height', '64.25px', '64.25px'],
    [314, 'height', '50vh', '50vh'],
    [315, 'maxWidth', '672', '672px'],
    [316, 'maxWidth', '-200', '0px'],
    [317, 'maxWidth', 'none', 'none'],
    [318, 'padding', '16', '16px'],
    [319, 'padding', '-8', '0px'],
    [320, 'padding', '12px 24px', '12px 24px'],
    [321, 'padding', '8px 16px 8px 16px', '8px 16px 8px 16px'],
    [322, 'gap', '12', '12px'],
    [323, 'gap', '-4px', '0px'],
    [324, 'gap', '0px', '0px'],
    [325, 'borderRadius', '24', '24px'],
    [326, 'borderRadius', '-100', '0px'],
    [327, 'borderRadius', '9999', '9999px'],
    [328, 'borderRadius', '50%', '50%'],
    [329, 'fontSize', '16', '16px'],
    [330, 'fontSize', '4', '8px'],
    [331, 'fontSize', '-14', '8px'],
    [332, 'fontSize', '0px', '8px'],
    [333, 'fontSize', '8', '8px'],
    [334, 'fontSize', '42.5px', '42.5px'],
    [335, 'fontSize', '1.5rem', '1.5rem'],
    [336, 'opacity', '0.5', '0.5'],
    [337, 'color', '#3b82f6', '#3b82f6'],
    [338, 'backgroundColor', 'transparent', 'transparent'],
    [339, 'border', '1.5px solid #fff', '1.5px solid #fff'],
    [340, 'boxShadow', 'none', 'none'],
  ];
  for (const [num, prop, input, expected] of numericNormCases) {
    it(`Case ${num}: normalizeNumericInput(${prop}, "${input}") -> "${expected}"`, () => {
      expect(normalizeNumericInput(prop, input)).toBe(expected);
    });
  }

  // =========================================================================
  // GROUP 2 (Cases 341–380): default-tokens (rgbToHex, extractFirstPx, stepTokenScale, matchTokenLabel)
  // =========================================================================
  const rgbHexCases: [number, string, string | null][] = [
    [341, 'rgb(0, 0, 0)', '#000000'],
    [342, 'rgb(255, 255, 255)', '#FFFFFF'],
    [343, 'rgb(59, 130, 246)', '#3B82F6'],
    [344, 'rgb(245, 158, 11)', '#F59E0B'],
    [345, 'rgba(16, 185, 129, 0.8)', '#10B981'],
    [346, 'rgba(0, 0, 0, 0)', null],
    [347, 'transparent', null],
    [348, '#3b82f6', '#3B82F6'],
    [349, '#FFFFFF', '#FFFFFF'],
    [350, 'not-a-color', null],
  ];
  for (const [num, raw, expected] of rgbHexCases) {
    it(`Case ${num}: rgbToHex("${raw}") -> ${expected}`, () => {
      expect(rgbToHex(raw)).toBe(expected);
    });
  }

  const firstPxCases: [number, string, number][] = [
    [351, '0px', 0],
    [352, '16px', 16],
    [353, '12px 24px', 12],
    [354, '24.5px', 24.5],
    [355, 'auto', 0],
    [356, 'none', 0],
  ];
  for (const [num, raw, expected] of firstPxCases) {
    it(`Case ${num}: extractFirstPx("${raw}") -> ${expected}`, () => {
      expect(extractFirstPx(raw)).toBe(expected);
    });
  }

  const stepCases: [number, string, 1 | -1, string][] = [
    [357, '0px', 1, '4px'],
    [358, '4px', 1, '8px'],
    [359, '8px', 1, '12px'],
    [360, '12px', 1, '16px'],
    [361, '16px', 1, '24px'],
    [362, '24px', 1, '9999px'],
    [363, '9999px', 1, '9999px'],
    [364, '24px', -1, '16px'],
    [365, '4px', -1, '0px'],
    [366, '0px', -1, '0px'],
  ];
  for (const [num, current, dir, expected] of stepCases) {
    it(`Case ${num}: stepTokenScale radius ${current} (${dir > 0 ? '+' : '-'}) -> ${expected}`, () => {
      expect(stepTokenScale(current, DEFAULT_RADIUS_TOKENS, dir).value).toBe(expected);
    });
  }

  const typoStepCases: [number, string, 1 | -1, string][] = [
    [367, '12px', 1, '14px'],
    [368, '14px', 1, '16px'],
    [369, '16px', 1, '18px'],
    [370, '18px', 1, '20px'],
    [371, '20px', 1, '24px'],
    [372, '14px', -1, '12px'],
    [373, '12px', -1, '12px'],
  ];
  for (const [num, current, dir, expected] of typoStepCases) {
    it(`Case ${num}: stepTokenScale typography ${current} (${dir > 0 ? '+' : '-'}) -> ${expected}`, () => {
      expect(stepTokenScale(current, DEFAULT_TYPOGRAPHY_TOKENS, dir).value).toBe(expected);
    });
  }

  it('Case 374: matchTokenLabel matches exact radius token name', () => {
    expect(matchTokenLabel('12px', DEFAULT_RADIUS_TOKENS)).toContain('radius-lg');
  });

  it('Case 375: matchTokenLabel matches exact color token via rgb()', () => {
    expect(matchTokenLabel('rgb(59, 130, 246)', DEFAULT_COLOR_TOKENS)).toContain('primary-500');
  });

  it('Case 376: matchTokenLabel falls back cleanly for custom unmatched values', () => {
    expect(matchTokenLabel('19px', DEFAULT_RADIUS_TOKENS)).toBe('19px');
  });

  it('Case 377: DEFAULT_SPACING_TOKENS has 8 ascending presets', () => {
    expect(DEFAULT_SPACING_TOKENS.length).toBe(8);
    expect(DEFAULT_SPACING_TOKENS[0].value).toBe('0px');
  });

  it('Case 378: DEFAULT_COLOR_TOKENS has 12 valid hex colors', () => {
    expect(DEFAULT_COLOR_TOKENS.length).toBe(12);
    for (const c of DEFAULT_COLOR_TOKENS) {
      expect(c.value).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('Case 379: stepTokenScale handles unknown starting value by snapping cleanly', () => {
    const next = stepTokenScale('10px', DEFAULT_RADIUS_TOKENS, 1);
    expect(next.value).toBeTruthy();
  });

  it('Case 380: stepTokenScale handles spacing scale stepping cleanly', () => {
    const next = stepTokenScale('0px', DEFAULT_SPACING_TOKENS, 1);
    expect(next.value).toBe('4px 8px');
  });

  // =========================================================================
  // GROUP 3 (Cases 381–420): Complex Patcher & Full Property Mapping (40 cases)
  // =========================================================================
  const weightCases: [number, string, string][] = [
    [381, '100', 'font-thin'],
    [382, '200', 'font-extralight'],
    [383, '300', 'font-light'],
    [384, '400', 'font-normal'],
    [385, '500', 'font-medium'],
    [386, '600', 'font-semibold'],
    [387, '700', 'font-bold'],
    [388, '800', 'font-extrabold'],
    [389, '900', 'font-black'],
  ];
  for (const [num, w, expected] of weightCases) {
    it(`Case ${num}: suggestTailwindClass fontWeight ${w} -> ${expected}`, () => {
      expect(suggestTailwindClass('fontWeight', w)).toBe(expected);
    });
  }

  const gapCases: [number, string, string][] = [
    [390, '0px', 'gap-0'],
    [391, '4px', 'gap-1'],
    [392, '8px', 'gap-2'],
    [393, '12px', 'gap-3'],
    [394, '16px', 'gap-4'],
    [395, '20px', 'gap-5'],
    [396, '24px', 'gap-6'],
    [397, '32px', 'gap-8'],
  ];
  for (const [num, g, expected] of gapCases) {
    it(`Case ${num}: suggestTailwindClass gap ${g} -> ${expected}`, () => {
      expect(suggestTailwindClass('gap', g)).toBe(expected);
    });
  }

  const miscTwCases: [number, SupportedCssProperty, string, string][] = [
    [398, 'width', 'auto', 'w-auto'],
    [399, 'width', '100%', 'w-full'],
    [400, 'height', 'auto', 'h-auto'],
    [401, 'height', '100%', 'h-full'],
    [402, 'boxShadow', 'none', 'shadow-none'],
    [403, 'boxShadow', '0 2px 8px rgba(0, 0, 0, 0.16)', 'shadow-sm'],
    [404, 'boxShadow', '0 10px 28px rgba(0, 0, 0, 0.26)', 'shadow-lg'],
    [405, 'boxShadow', '0 20px 48px rgba(0, 0, 0, 0.38)', 'shadow-2xl'],
    [406, 'border', 'none', 'border-0'],
    [407, 'border', '1px solid #ffffff', 'border border-[#ffffff]'],
    [408, 'transition', 'none', 'transition-none'],
    [409, 'transition', 'all 150ms ease', 'transition-all duration-150 ease-out'],
    [410, 'transition', 'all 500ms ease', 'transition-all duration-500 ease-out'],
    [411, 'hoverEffect', 'scale', 'transition-transform duration-200 hover:scale-[1.03] active:scale-[0.99]'],
    [412, 'hoverEffect', 'glow', 'transition-all duration-200 hover:shadow-[0_0_26px_rgba(59,130,246,0.5)]'],
    [413, 'hoverEffect', 'shimmer', 'relative overflow-hidden transition-all duration-300'],
  ];
  for (const [num, prop, val, expected] of miscTwCases) {
    it(`Case ${num}: suggestTailwindClass(${prop}, "${val}") -> "${expected}"`, () => {
      expect(suggestTailwindClass(prop, val)).toBe(expected);
    });
  }

  it('Case 414: Tailwind patcher edits Shadcn/Radix JSX button with data-slot and onClick', () => {
    const jsx = `<button data-slot="button" type="button" onClick={() => open()} className="inline-flex rounded-md bg-[#3b82f6] text-white px-4 py-2">Sign Up</button>`;
    const res = patchTailwindClassesInSource(jsx, {
      tagName: 'button',
      textSnippet: 'Sign Up',
      existingClasses: ['inline-flex', 'rounded-md', 'bg-[#3b82f6]', 'text-white'],
      changes: [
        { property: 'borderRadius', cssAfter: '9999px' },
        { property: 'fontSize', cssAfter: '16px' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('rounded-full');
    expect(res.updated).toContain('text-base');
    expect(res.updated).toContain('text-white');
    expect(res.updated).toContain('onClick={() => open()}');
  });

  it('Case 415: Tailwind patcher edits fontSize WITHOUT deleting text-[#a1a1aa] hex color', () => {
    const jsx = `<p className="mt-4 text-sm text-[#a1a1aa]">Craft coffee in Saigon</p>`;
    const res = patchTailwindClassesInSource(jsx, {
      tagName: 'p',
      textSnippet: 'Craft coffee in Saigon',
      existingClasses: ['mt-4', 'text-sm', 'text-[#a1a1aa]'],
      changes: [{ property: 'fontSize', cssAfter: '18px' }],
    });
    expect(res.updated).toContain('text-lg');
    expect(res.updated).toContain('text-[#a1a1aa]');
    expect(res.updated).not.toContain('text-sm');
  });

  it('Case 416: Tailwind patcher edits color WITHOUT deleting text-[21px] arbitrary fontSize', () => {
    const jsx = `<p className="text-[21px] text-[#424242]">I live in Can Tho</p>`;
    const res = patchTailwindClassesInSource(jsx, {
      tagName: 'p',
      textSnippet: 'I live in Can Tho',
      existingClasses: ['text-[21px]', 'text-[#424242]'],
      changes: [{ property: 'color', cssAfter: '#111827' }],
    });
    expect(res.updated).toContain('text-[21px]');
    expect(res.updated).toContain('text-[#111827]');
    expect(res.updated).not.toContain('text-[#424242]');
  });

  it('Case 417: HTML patcher handles uppercase <BUTTON> tags cleanly', () => {
    const html = `<BUTTON class="cta">Order Coffee</BUTTON>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'button',
      textSnippet: 'Order Coffee',
      existingClasses: ['cta'],
      changes: [{ property: 'padding', cssAfter: '12px 24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('style="padding: 12px 24px"');
  });

  it('Case 418: CSS patcher handles minified single-line CSS cleanly', () => {
    const css = `.a{color:#000}.portfolio-card{border-radius:12px;padding:20px}.b{margin:0}`;
    const res = patchCssFileWithSpec(css, {
      selector: 'article.portfolio-card',
      tagName: 'article',
      existingClasses: ['portfolio-card'],
      changes: [{ property: 'borderRadius', cssAfter: '24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('border-radius: 24px;');
    expect(res.updated).toContain('.a{color:#000}');
  });

  it('Case 419: CSS patcher replaces property value even when original has !important', () => {
    const css = `.hero-btn {\n  font-size: 14px !important;\n}\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'button.hero-btn',
      tagName: 'button',
      existingClasses: ['hero-btn'],
      changes: [{ property: 'fontSize', cssAfter: '18px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('font-size: 18px;');
  });

  it('Case 420: Tailwind patcher updates template literal prefix while keeping ternary expression intact', () => {
    const jsx = `<div className={\`rounded-md p-4 \${isDark ? 'bg-zinc-900' : 'bg-white'}\`}>Panel Content</div>`;
    const res = patchTailwindClassesInSource(jsx, {
      tagName: 'div',
      textSnippet: 'Panel Content',
      existingClasses: ['rounded-md', 'p-4'],
      changes: [{ property: 'padding', cssAfter: '24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('p-6');
    expect(res.updated).toContain("${isDark ? 'bg-zinc-900' : 'bg-white'}");
  });

  // =========================================================================
  // GROUP 4 (Cases 421–460): Deep i18n Integrity & Zero Leakage Check (40 cases)
  // =========================================================================
  const nonViLocales: LensPLocale[] = ['en', 'ja', 'ko', 'zh', 'es'];
  const vietnameseOnlyDiacritics = /[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/;

  const leakageChecks: [number, LensPLocale, keyof typeof TRANSLATIONS.en][] = [
    [421, 'en', 'openBrandKit'],
    [422, 'en', 'brandKitTitle'],
    [423, 'en', 'saveCode'],
    [424, 'en', 'confirmActionLive'],
    [425, 'en', 'promptPlaceholder'],
    [426, 'ja', 'openBrandKit'],
    [427, 'ja', 'brandKitTitle'],
    [428, 'ja', 'saveCode'],
    [429, 'ja', 'confirmActionLive'],
    [430, 'ja', 'promptPlaceholder'],
    [431, 'ko', 'openBrandKit'],
    [432, 'ko', 'brandKitTitle'],
    [433, 'ko', 'saveCode'],
    [434, 'ko', 'confirmActionLive'],
    [435, 'ko', 'promptPlaceholder'],
    [436, 'zh', 'openBrandKit'],
    [437, 'zh', 'brandKitTitle'],
    [438, 'zh', 'saveCode'],
    [439, 'zh', 'confirmActionLive'],
    [440, 'zh', 'promptPlaceholder'],
    [441, 'es', 'openBrandKit'],
    [442, 'es', 'brandKitTitle'],
    [443, 'es', 'saveCode'],
    [444, 'es', 'confirmActionLive'],
    [445, 'es', 'promptPlaceholder'],
  ];
  for (const [num, loc, key] of leakageChecks) {
    it(`Case ${num}: ${loc}.${key} contains zero leaked Vietnamese diacritics`, () => {
      expect(vietnameseOnlyDiacritics.test(TRANSLATIONS[loc][key])).toBe(false);
    });
  }

  for (let i = 0; i < nonViLocales.length; i += 1) {
    const loc = nonViLocales[i];
    it(`Case ${446 + i}: ALL keys in "${loc}" contain zero leaked Vietnamese diacritics`, () => {
      const dict = TRANSLATIONS[loc];
      for (const [k, v] of Object.entries(dict)) {
        expect(vietnameseOnlyDiacritics.test(v), `Leaked VI in ${loc}.${k}: ${v}`).toBe(false);
      }
    });
  }

  const allKeysToCheckNoUndefined: [number, LensPLocale][] = [
    [451, 'vi'],
    [452, 'en'],
    [453, 'ja'],
    [454, 'ko'],
    [455, 'zh'],
    [456, 'es'],
  ];
  for (const [num, loc] of allKeysToCheckNoUndefined) {
    it(`Case ${num}: Zero "undefined" or "NaN" strings anywhere in "${loc}" dictionary`, () => {
      for (const v of Object.values(TRANSLATIONS[loc])) {
        expect(v).not.toContain('undefined');
        expect(v).not.toContain('NaN');
      }
    });
  }

  it('Case 457: Japanese dictionary uses authentic Japanese characters', () => {
    expect(/[\u3040-\u30FF\u4E00-\u9FFF]/.test(TRANSLATIONS.ja.brandKitTitle)).toBe(true);
  });

  it('Case 458: Korean dictionary uses authentic Hangul characters', () => {
    expect(/[\uAC00-\uD7AF]/.test(TRANSLATIONS.ko.brandKitTitle)).toBe(true);
  });

  it('Case 459: Simplified Chinese dictionary uses authentic Hanzi characters', () => {
    expect(/[\u4E00-\u9FFF]/.test(TRANSLATIONS.zh.brandKitTitle)).toBe(true);
  });

  it('Case 460: Spanish dictionary uses authentic Spanish copy', () => {
    expect(TRANSLATIONS.es.confirmSyncTitleLive).toContain('¿');
  });

  // =========================================================================
  // GROUP 5 (Cases 461–485): style-scanner.ts & Real DOM Scanning (25 cases)
  // =========================================================================
  it('Case 461: scanPageDesignTokens returns non-empty color, spacing, radius, typography sets', () => {
    document.body.innerHTML = `<main><button style="background-color:#3b82f6;border-radius:12px;font-size:16px">Hi</button></main>`;
    const set = scanPageDesignTokens(document);
    expect(set.colors.length).toBeGreaterThan(0);
    expect(set.spacing.length).toBeGreaterThan(0);
    expect(set.radius.length).toBeGreaterThan(0);
    expect(set.typography.length).toBeGreaterThan(0);
  });

  it('Case 462: scanPageDesignTokens skips LensP own UI elements ([data-lensp-ui="true"])', () => {
    document.body.innerHTML = `
      <div data-lensp-ui="true" style="background-color:#123456;color:#abcdef">LensP UI</div>
      <main><p style="color:#111111">Real Page</p></main>
    `;
    const set = scanPageDesignTokens(document);
    expect(set.colors.some((c) => c.value.toUpperCase() === '#123456')).toBe(false);
    expect(set.colors.some((c) => c.value.toUpperCase() === '#ABCDEF')).toBe(false);
  });

  it('Case 463: scanPageDesignTokens records valid ISO scannedAt timestamp', () => {
    const set = scanPageDesignTokens(document);
    expect(Date.parse(set.scannedAt)).not.toBeNaN();
  });

  it('Case 464: scanPageDesignTokens deduplicates identical colors across 20 elements', () => {
    document.body.innerHTML = Array.from(
      { length: 20 },
      () => `<div style="background-color:#f59e0b;color:#ffffff">Item</div>`,
    ).join('');
    const set = scanPageDesignTokens(document);
    const amberCount = set.colors.filter((c) => c.value.toUpperCase() === '#F59E0B').length;
    expect(amberCount).toBeLessThanOrEqual(1);
  });

  it('Case 465: scanPageDesignTokens works cleanly on empty document body', () => {
    document.body.innerHTML = '';
    const set = scanPageDesignTokens(document);
    expect(set.colors.length).toBeGreaterThanOrEqual(DEFAULT_COLOR_TOKENS.length);
  });

  // Cases 466–485: 20 diverse DOM structures scanned safely by scanPageDesignTokens & generateStableSelector
  const domStructures: [number, string][] = [
    [466, '<header><nav><a href="/">Home</a></nav></header>'],
    [467, '<form><label>Email</label><input type="email" /></form>'],
    [468, '<table><thead><tr><th>Plan</th></tr></thead><tbody><tr><td>Pro</td></tr></tbody></table>'],
    [469, '<article><h1>Blog</h1><p>Paragraph</p></article>'],
    [470, '<aside><ul class="menu"><li>One</li><li>Two</li></ul></aside>'],
    [471, '<figure><img alt="Logo" /><figcaption>Caption</figcaption></figure>'],
    [472, '<details open><summary>FAQ</summary><p>Answer</p></details>'],
    [473, '<dialog open><p>Confirm</p><button>OK</button></dialog>'],
    [474, '<section class="grid grid-cols-3"><div>1</div><div>2</div><div>3</div></section>'],
    [475, '<footer><small>© 2026 LensP</small></footer>'],
    [476, '<div role="tablist"><button role="tab">Design</button><button role="tab">Code</button></div>'],
    [477, '<div class="hover:bg-blue-500 focus:ring-2 sm:p-4">Responsive</div>'],
    [478, '<button data-testid="buy-now" class="btn/primary">Buy</button>'],
    [479, '<span id="badge_1" class="text-[11px] leading-[1.4]">New</span>'],
    [480, '<div class="bg-[#09090b]/95 border-white/[0.08]">Glass</div>'],
    [481, '<section id="faq"><h2 class="title:main">Questions</h2></section>'],
    [482, '<div data-component="HeroCard"><h3>Card</h3></div>'],
    [483, '<a href="https://github.com" target="_blank">GitHub</a>'],
    [484, '<video controls></video>'],
    [485, '<canvas width="100" height="100"></canvas>'],
  ];
  for (const [num, html] of domStructures) {
    it(`Case ${num}: Scanner & selector handle real DOM structure safely`, () => {
      document.body.innerHTML = html;
      const set = scanPageDesignTokens(document);
      expect(set.colors.length).toBeGreaterThan(0);
      const first = document.body.firstElementChild!;
      const sel = generateStableSelector(first);
      expect(document.querySelector(sel)).toBe(first);
    });
  }

  // =========================================================================
  // GROUP 6 (Cases 486–500): Adversarial Fuzzing & Concurrency Stress (15 cases)
  // =========================================================================
  it('Case 486: Tailwind patcher survives regex metacharacters in textSnippet', () => {
    const src = `<button className="rounded p-2">Price: $99.00 (Save 50%+) [Pro]*</button>`;
    expect(() =>
      patchTailwindClassesInSource(src, {
        tagName: 'button',
        textSnippet: 'Price: $99.00 (Save 50%+) [Pro]*',
        existingClasses: ['rounded', 'p-2'],
        changes: [{ property: 'borderRadius', cssAfter: '16px' }],
      }),
    ).not.toThrow();
  });

  it('Case 487: HTML patcher survives regex metacharacters in textSnippet', () => {
    const html = `<p class="price">$100 + (tax) ^ [USD]</p>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'p',
      textSnippet: '$100 + (tax) ^ [USD]',
      existingClasses: ['price'],
      changes: [{ property: 'fontWeight', cssAfter: '700' }],
    });
    expect(res.appliedCount).toBe(1);
  });

  it('Case 488: CSS patcher survives regex metacharacters in class names', () => {
    const css = `.card { padding: 8px; }\n`;
    expect(() =>
      patchCssFileWithSpec(css, {
        selector: 'div.w-[100%].p-[12px]',
        tagName: 'div',
        existingClasses: ['w-[100%]', 'p-[12px]', 'card'],
        changes: [{ property: 'padding', cssAfter: '16px' }],
      }),
    ).not.toThrow();
  });

  it('Case 489: Tailwind patcher handles huge 50KB source file cleanly and fast', () => {
    const huge =
      '<div className="p-2">filler</div>\n'.repeat(1500) +
      '<button className="rounded bg-[#3b82f6]">Final CTA Target</button>';
    const res = patchTailwindClassesInSource(huge, {
      tagName: 'button',
      textSnippet: 'Final CTA Target',
      existingClasses: ['rounded', 'bg-[#3b82f6]'],
      changes: [{ property: 'borderRadius', cssAfter: '24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('rounded-3xl');
  });

  it('Case 490: Brand Kit parser handles huge 20KB CSS file cleanly', () => {
    const hugeCss = ':root {\n' + Array.from({ length: 300 }, (_, i) => `  --c-${i}: #3b82f6;`).join('\n') + '\n}';
    const kit = parseBrandKitFile('huge.dev', 'huge.css', hugeCss);
    expect(kit.colors.length).toBeGreaterThan(0);
  });

  it('Case 491: Prompt & JSON export survive Emoji + CJK + Arabic RTL text', () => {
    const spec = {
      id: 'rtl_1',
      pageUrl: 'https://global.dev',
      element: {
        friendlyLabel: '🚀 مرحبا بالعالم こんにちは',
        tagName: 'h1',
        selector: '#hero > h1',
        textSnippet: '🚀 مرحبا بالعالم こんにちは',
      },
      changes: [
        {
          property: 'fontSize' as const,
          cssBefore: '24px',
          cssAfter: '36px',
          tokenBefore: 'text-2xl',
          tokenAfter: 'text-4xl',
        },
      ],
      uxRationale: 'RTL + Emoji support',
      status: 'ready' as const,
      createdAt: '2026-12-31T00:00:00Z',
    };
    expect(buildAiMarkdownPrompt([spec])).toContain('مرحبا بالعالم');
    expect(JSON.parse(buildJsonExport([spec]))[0].element.textSnippet).toContain('🚀');
  });

  it('Case 492: DomPreviewEngine handles 50 rapid apply/revert cycles with zero memory leak', () => {
    document.body.innerHTML = `<div id="stress">Stress</div>`;
    const engine = new DomPreviewEngine();
    for (let i = 0; i < 50; i += 1) {
      engine.apply('#stress', 'padding', `${i + 4}px`, document);
      engine.revert('#stress', 'padding', document);
    }
    expect((document.getElementById('stress') as HTMLElement).style.padding).toBe('');
    expect(engine.resetAll()).toBe(0);
  });

  it('Case 493: DomPreviewEngine handles rapid overwrite of same property 30 times and reverts to original', () => {
    document.body.innerHTML = `<div id="ow" style="border-radius: 6px">Box</div>`;
    const engine = new DomPreviewEngine();
    for (let i = 1; i <= 30; i += 1) {
      engine.apply('#ow', 'borderRadius', `${i}px`, document);
    }
    engine.revert('#ow', 'borderRadius', document);
    expect((document.getElementById('ow') as HTMLElement).style.borderRadius).toBe('6px');
  });

  it('Case 494: OAuth Worker handles unknown path cleanly with 200 JSON health', async () => {
    const res = await oauthWorker.fetch(
      new Request('https://lensp-github-oauth.trantrong.workers.dev/unknown-path'),
      { GITHUB_CLIENT_ID: 'cid', GITHUB_CLIENT_SECRET: 'csec' },
    );
    expect(res.status).toBe(200);
  });

  it('Case 495: OAuth Worker escapes quotes & script tags in error_description', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error_description: `"><script>evil('x')</script>` }),
        { headers: { 'content-type': 'application/json' } },
      )) as typeof fetch;
    try {
      const cookieVal = encodeURIComponent(
        JSON.stringify({ state: 'st_xss', origin: 'https://lensp.dev' }),
      );
      const res = await oauthWorker.fetch(
        new Request(
          'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=1&state=st_xss',
          { headers: { cookie: `lensp_oauth_ctx=${cookieVal}` } },
        ),
        { GITHUB_CLIENT_ID: 'cid', GITHUB_CLIENT_SECRET: 'csec' },
      );
      const html = await res.text();
      expect(html).not.toContain(`<script>evil('x')</script>`);
      expect(html).toContain('&quot;&gt;&lt;script&gt;');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 496: normalizeNumericInput handles non-numeric garbage without producing NaNpx', () => {
    const out = normalizeNumericInput('width', 'abc123xyz');
    expect(out).not.toContain('NaN');
  });

  it('Case 497: rgbToHex handles extra whitespace inside rgb(  59 ,  130 ,  246  )', () => {
    expect(rgbToHex('rgb(  59 ,  130 ,  246  )')).toBe('#3B82F6');
  });

  it('Case 498: patchHtmlInlineStylesInSource handles empty source safely', () => {
    expect(
      patchHtmlInlineStylesInSource('', {
        tagName: 'div',
        textSnippet: 'Hello',
        existingClasses: [],
        changes: [{ property: 'color', cssAfter: '#fff' }],
      }).appliedCount,
    ).toBe(0);
  });

  it('Case 499: patchCssFileWithSpec handles empty CSS safely', () => {
    expect(
      patchCssFileWithSpec('', {
        selector: '.btn',
        tagName: 'button',
        existingClasses: ['btn'],
        changes: [{ property: 'color', cssAfter: '#fff' }],
      }).appliedCount,
    ).toBe(0);
  });

  it('Case 500: patchTailwindClassesInSource handles empty TSX safely', () => {
    expect(
      patchTailwindClassesInSource('', {
        tagName: 'button',
        textSnippet: 'Click',
        existingClasses: ['btn'],
        changes: [{ property: 'color', cssAfter: '#fff' }],
      }).appliedCount,
    ).toBe(0);
  });
});
