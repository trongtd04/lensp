import { describe, expect, it } from 'vitest';
import oauthWorker from '../oauth-worker/src/index';
import { DomPreviewEngine } from '../src/content/dom-preview';
import {
  AI_PROVIDER_PRESETS,
  DEFAULT_AI_VAULT,
  computeQuotaWindows,
  getActiveConnection,
  getProviderPreset,
  getWebAiTarget,
  resolveActiveModelOption,
  type AiProviderId,
} from '../src/types/ai';
import type { SupportedCssProperty } from '../src/types/messages';
import { createProjectForSite, getSiteKey, isAutoRestrictedSite } from '../src/types/project';
import type { UIChangeSpec } from '../src/types/change-spec';
import {
  LENSP_BRAND_STYLE_ID,
  applyBrandKitLiveToDocument,
  createBrandKitFromTemplate,
  exportBrandKitToCss,
  parseBrandKitFile,
  patchBrandKitColorsInTsxSource,
  patchBrandKitIntoCssSource,
  resetBrandKitLiveFromDocument,
  scanWholeSiteBrandKit,
} from '../src/utils/brand-kit';
import {
  BLUR_PRESETS,
  HOVER_EFFECT_PRESETS,
  MOTION_PRESETS,
  SHADOW_GLOW_PRESETS,
  detectMotionPresetFromCss,
  getQuickEffectSuggestions,
} from '../src/utils/effects-presets';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  getLocaleMeta,
  translate,
  type LensPLocale,
} from '../src/utils/i18n';
import {
  buildAiMarkdownPrompt,
  buildComponentDragSnippet,
  buildJsonExport,
  buildMultiComponentDragSnippet,
} from '../src/utils/prompt-builder';
import {
  buildBreadcrumbChain,
  buildFriendlyLabel,
  extractTextSnippet,
  generateStableSelector,
} from '../src/utils/selector';
import {
  loadBrandKit,
  loadChangeQueue,
  loadGitHubConfig,
  loadLocale,
  loadProjectRegistry,
  saveBrandKit,
  saveChangeQueue,
  saveGitHubConfig,
  saveLocale,
  saveProjectRegistry,
} from '../src/utils/storage';
import {
  extractTailwindTokensForProperty,
  patchCssFileWithSpec,
  patchHtmlInlineStylesInSource,
  patchSourceAuto,
  patchTailwindClassesInSource,
  snapPxToTailwindMaxWidth,
  suggestTailwindClass,
} from '../src/utils/tailwind-mapper';

const LOCALE_CODES: LensPLocale[] = ['vi', 'en', 'ja', 'ko', 'zh', 'es'];

function makeSpec(id: string, prop: SupportedCssProperty, after: string, status: 'draft' | 'ready' = 'draft'): UIChangeSpec {
  return {
    id,
    pageUrl: 'https://demo.lensp.dev',
    element: {
      friendlyLabel: `Element ${id}`,
      tagName: 'div',
      selector: `#el-${id}`,
      textSnippet: `Sample ${id}`,
    },
    changes: [
      {
        property: prop,
        cssBefore: '0px',
        cssAfter: after,
        tokenBefore: 'none',
        tokenAfter: after,
      },
    ],
    uxRationale: `Polish ${id}`,
    status,
    createdAt: '2026-12-31T00:00:00Z',
  };
}

describe('LensP +200 Extra Real-World Scenarios (Cases 101–300)', () => {
  // =========================================================================
  // GROUP 1 (Cases 101–130): 6-Language Matrix, Onboarding, Confirm Modal & Voice Mic
  // =========================================================================
  const localeOnboardingCases: [number, LensPLocale][] = [
    [101, 'en'],
    [102, 'vi'],
    [103, 'ja'],
    [104, 'ko'],
    [105, 'zh'],
    [106, 'es'],
  ];
  for (const [num, code] of localeOnboardingCases) {
    it(`Case ${num}: Onboarding all 6 steps are non-empty and localized for ${code}`, () => {
      const d = TRANSLATIONS[code];
      expect(d.onboardingStep1Title.length).toBeGreaterThan(2);
      expect(d.onboardingStep2Title.length).toBeGreaterThan(2);
      expect(d.onboardingStep3Title.length).toBeGreaterThan(2);
      expect(d.onboardingStep4Body.length).toBeGreaterThan(10);
      expect(d.onboardingStep5Body.length).toBeGreaterThan(10);
      expect(d.onboardingStep6Body.length).toBeGreaterThan(10);
    });
  }

  const localeModalCases: [number, LensPLocale][] = [
    [107, 'en'],
    [108, 'vi'],
    [109, 'ja'],
    [110, 'ko'],
    [111, 'zh'],
    [112, 'es'],
  ];
  for (const [num, code] of localeModalCases) {
    it(`Case ${num}: Confirmation modal strings (Local/Live/PR) are complete for ${code}`, () => {
      const d = TRANSLATIONS[code];
      expect(d.confirmSyncTitleLocal.length).toBeGreaterThan(3);
      expect(d.confirmSyncTitleLive.length).toBeGreaterThan(3);
      expect(d.confirmSyncTitlePr.length).toBeGreaterThan(3);
      expect(d.confirmCancel.length).toBeGreaterThan(1);
      expect(d.confirmFooterHint).toContain('Ctrl+Z');
    });
  }

  const localeEffectCases: [number, LensPLocale][] = [
    [113, 'en'],
    [114, 'vi'],
    [115, 'ja'],
    [116, 'ko'],
    [117, 'zh'],
    [118, 'es'],
  ];
  for (const [num, code] of localeEffectCases) {
    it(`Case ${num}: Effects & Motion preset UI labels are complete for ${code}`, () => {
      const d = TRANSLATIONS[code];
      expect(d.effectGlass.length).toBeGreaterThan(1);
      expect(d.effectShadow.length).toBeGreaterThan(1);
      expect(d.effectGlow.length).toBeGreaterThan(1);
      expect(d.motionFadeUp.length).toBeGreaterThan(1);
      expect(d.motionPulseGlow.length).toBeGreaterThan(1);
    });
  }

  const voiceDictationMatrix: [number, LensPLocale, string, string][] = [
    [119, 'en', 'en-US', 'Increase card padding to 24px and add subtle shadow'],
    [120, 'vi', 'vi-VN', 'Tăng khoảng đệm thẻ lên 24px và thêm bóng đổ nhẹ'],
    [121, 'ja', 'ja-JP', 'カードの余白を24pxにして柔らかい影を追加して'],
    [122, 'ko', 'ko-KR', '카드 패딩을 24px로 늘리고 부드러운 그림자를 추가해줘'],
    [123, 'zh', 'zh-CN', '把卡片内边距改为24px并添加柔和阴影'],
    [124, 'es', 'es-ES', 'Aumenta el relleno de la tarjeta a 24px con sombra suave'],
  ];
  for (const [num, code, expectedLang, transcript] of voiceDictationMatrix) {
    it(`Case ${num}: Voice Mic metadata & transcript handling for ${code} (${expectedLang})`, () => {
      const meta = getLocaleMeta(code);
      expect(meta.speechLang).toBe(expectedLang);
      expect(transcript.trim().length).toBeGreaterThan(8);
      expect(translate(code, 'promptVoiceStart').length).toBeGreaterThan(3);
      expect(translate(code, 'promptVoiceStop').length).toBeGreaterThan(3);
    });
  }

  it('Case 125: Brand Kit imported feedback interpolates file name & color count across all 6 locales', () => {
    for (const code of LOCALE_CODES) {
      const msg = translate(code, 'brandKitImportedFeedback', { n: 8, file: 'tokens.json' });
      expect(msg).toContain('8');
      expect(msg).toContain('tokens.json');
    }
  });

  it('Case 126: Multi-component selection counter interpolates across all 6 locales', () => {
    for (const code of LOCALE_CODES) {
      expect(translate(code, 'selectedMultiple', { n: 4 })).toContain('4');
    }
  });

  it('Case 127: Save Code counter interpolates across all 6 locales', () => {
    for (const code of LOCALE_CODES) {
      expect(translate(code, 'saveCode', { n: 9 })).toContain('9');
    }
  });

  it('Case 128: Sync All counter interpolates across all 6 locales', () => {
    for (const code of LOCALE_CODES) {
      expect(translate(code, 'queueSaveAll', { n: 12 })).toContain('12');
    }
  });

  it('Case 129: Brand Kit pages count interpolates across all 6 locales', () => {
    for (const code of LOCALE_CODES) {
      expect(translate(code, 'brandKitPagesCount', { n: 6 })).toContain('6');
    }
  });

  it('Case 130: SUPPORTED_LOCALES have unique codes, shortLabels, and speechLangs', () => {
    expect(new Set(SUPPORTED_LOCALES.map((l) => l.code)).size).toBe(6);
    expect(new Set(SUPPORTED_LOCALES.map((l) => l.shortLabel)).size).toBe(6);
    expect(new Set(SUPPORTED_LOCALES.map((l) => l.speechLang)).size).toBe(6);
  });

  // =========================================================================
  // GROUP 2 (Cases 131–165): Tailwind / HTML / CSS Patcher Stress Matrix (35 cases)
  // =========================================================================
  const radiusCases: [number, string, string][] = [
    [131, '0px', 'rounded-none'],
    [132, '4px', 'rounded'],
    [133, '8px', 'rounded-lg'],
    [134, '12px', 'rounded-xl'],
    [135, '16px', 'rounded-2xl'],
    [136, '24px', 'rounded-3xl'],
    [137, '9999px', 'rounded-full'],
  ];
  for (const [num, px, expected] of radiusCases) {
    it(`Case ${num}: suggestTailwindClass borderRadius ${px} -> ${expected}`, () => {
      expect(suggestTailwindClass('borderRadius', px)).toBe(expected);
    });
  }

  const fontSizeCases: [number, string, string][] = [
    [138, '12px', 'text-xs'],
    [139, '14px', 'text-sm'],
    [140, '16px', 'text-base'],
    [141, '18px', 'text-lg'],
    [142, '20px', 'text-xl'],
    [143, '24px', 'text-2xl'],
    [144, '36px', 'text-4xl'],
    [145, '48px', 'text-5xl'],
    [146, '21px', 'text-[21px]'],
  ];
  for (const [num, px, expected] of fontSizeCases) {
    it(`Case ${num}: suggestTailwindClass fontSize ${px} -> ${expected}`, () => {
      expect(suggestTailwindClass('fontSize', px)).toBe(expected);
    });
  }

  const paddingCases: [number, string, string][] = [
    [147, '0px', 'p-0'],
    [148, '4px', 'p-1'],
    [149, '8px', 'p-2'],
    [150, '12px', 'p-3'],
    [151, '16px', 'p-4'],
    [152, '20px', 'p-5'],
    [153, '24px', 'p-6'],
    [154, '32px', 'p-8'],
    [155, '12px 16px', 'px-4 py-3'],
    [156, '16px 24px', 'px-6 py-4'],
  ];
  for (const [num, val, expected] of paddingCases) {
    it(`Case ${num}: suggestTailwindClass padding "${val}" -> ${expected}`, () => {
      expect(suggestTailwindClass('padding', val)).toBe(expected);
    });
  }

  it('Case 157: Auto Layout flex + direction + justify + align map to clean Tailwind classes', () => {
    expect(suggestTailwindClass('display', 'flex')).toBe('flex');
    expect(suggestTailwindClass('flexDirection', 'column')).toBe('flex-col');
    expect(suggestTailwindClass('justifyContent', 'space-between')).toBe('justify-between');
    expect(suggestTailwindClass('alignItems', 'center')).toBe('items-center');
  });

  it('Case 158: extractTailwindTokensForProperty separates text-color from text-size', () => {
    const classes = ['text-sm', 'text-center', 'text-[#3b82f6]', 'font-bold'];
    expect(extractTailwindTokensForProperty(classes, 'fontSize')).toEqual(['text-sm']);
    expect(extractTailwindTokensForProperty(classes, 'textAlign')).toEqual(['text-center']);
    expect(extractTailwindTokensForProperty(classes, 'color')).toEqual(['text-[#3b82f6]']);
  });

  it('Case 159: Tailwind patcher handles single-quoted className', () => {
    const src = `<button className='rounded bg-[#3b82f6] px-4'>Submit Order</button>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'button',
      textSnippet: 'Submit Order',
      existingClasses: ['rounded', 'bg-[#3b82f6]', 'px-4'],
      changes: [{ property: 'borderRadius', cssAfter: '16px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('rounded-2xl');
  });

  it('Case 160: Tailwind patcher handles multiline JSX opening tag', () => {
    const src = `<a\n  href="#book"\n  className="inline-flex rounded bg-[#3b82f6] px-5 py-2"\n>\n  <span>Reserve Table</span>\n</a>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'a',
      textSnippet: 'Reserve Table',
      existingClasses: ['inline-flex', 'rounded', 'bg-[#3b82f6]'],
      changes: [{ property: 'backgroundColor', cssAfter: '#F59E0B' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('bg-[#F59E0B]');
  });

  it('Case 161: HTML patcher merges single-quoted style attribute cleanly', () => {
    const html = `<h2 class='sub' style='font-size: 16px'>Our Coffee</h2>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'h2',
      textSnippet: 'Our Coffee',
      existingClasses: ['sub'],
      changes: [{ property: 'fontSize', cssAfter: '22px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('font-size: 22px');
  });

  it('Case 162: CSS patcher handles multiple rules and picks highest-scoring class match', () => {
    const css = `.header { padding: 8px; }\n.hero-cta.primary { padding: 10px; color: #fff; }\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'a.hero-cta.primary',
      tagName: 'a',
      existingClasses: ['hero-cta', 'primary'],
      changes: [{ property: 'padding', cssAfter: '14px 24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('.header { padding: 8px; }');
    expect(res.updated).toContain('padding: 14px 24px;');
  });

  it('Case 163: CSS patcher preserves existing properties when appending new ones', () => {
    const css = `.badge {\n  display: inline-flex;\n  font-size: 12px;\n}\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'span.badge',
      tagName: 'span',
      existingClasses: ['badge'],
      changes: [{ property: 'opacity', cssAfter: '0.9' }],
    });
    expect(res.updated).toContain('display: inline-flex;');
    expect(res.updated).toContain('font-size: 12px;');
    expect(res.updated).toContain('opacity: 0.9;');
  });

  it('Case 164: CSS patcher ignores rules with no matching id or class', () => {
    const css = `.unrelated { color: red; }\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'div.missing',
      tagName: 'div',
      existingClasses: ['missing'],
      changes: [{ property: 'color', cssAfter: '#000' }],
    });
    expect(res.appliedCount).toBe(0);
    expect(res.updated).toBe(css);
  });

  it('Case 165: snapPxToTailwindMaxWidth clamps tiny widths to >= 48px', () => {
    expect(snapPxToTailwindMaxWidth(10).px).toBe(48);
    expect(snapPxToTailwindMaxWidth(1280).twClass).toBe('max-w-7xl');
  });

  // =========================================================================
  // GROUP 3 (Cases 166–195): Brand Kit Edge Cases & Real Palettes (30 cases)
  // =========================================================================
  it('Case 166: Brand Kit parses Tailwind v4 @theme block', () => {
    const css = `@theme {\n  --color-brand: #E11D48;\n  --color-bg: #0F172A;\n  --radius-card: 20px;\n}`;
    const kit = parseBrandKitFile('tw4.dev', 'theme.css', css);
    expect(kit.colors.some((c) => c.value.toUpperCase() === '#E11D48')).toBe(true);
    expect(kit.radii.some((r) => r.value === '20px')).toBe(true);
  });

  it('Case 167: Brand Kit parses rgb() values in CSS variables', () => {
    const css = `:root { --primary: rgb(245, 158, 11); --text: rgb(255, 255, 255); }`;
    const kit = parseBrandKitFile('rgb.dev', 'rgb.css', css);
    expect(kit.colors.some((c) => c.value.toUpperCase() === '#F59E0B')).toBe(true);
  });

  it('Case 168: Brand Kit parses rgba() values in CSS variables', () => {
    const css = `:root { --accent: rgba(16, 185, 129, 1); }`;
    const kit = parseBrandKitFile('rgba.dev', 'rgba.css', css);
    expect(kit.colors.some((c) => c.value.toUpperCase() === '#10B981')).toBe(true);
  });

  it('Case 169: Brand Kit parses DESIGN.md with backtick hex codes', () => {
    const md = `- Primary: \`#6366F1\`\n- Surface: \`#18181B\`\n- Heading H1: \`44px\``;
    const kit = parseBrandKitFile('md2.dev', 'DESIGN.md', md);
    expect(kit.colors.some((c) => c.value.toUpperCase() === '#6366F1')).toBe(true);
    expect(kit.fontSizes.some((f) => f.value === '44px')).toBe(true);
  });

  it('Case 170: Brand Kit handles malformed JSON gracefully without crashing', () => {
    const kit = parseBrandKitFile('broken.dev', 'broken.json', '{ invalid json ###');
    expect(kit.colors.length).toBeGreaterThanOrEqual(1);
  });

  const templateCases: [number, 'dark-saas' | 'light-minimal' | 'vibrant-studio'][] = [
    [171, 'dark-saas'],
    [172, 'light-minimal'],
    [173, 'vibrant-studio'],
  ];
  for (const [num, tpl] of templateCases) {
    it(`Case ${num}: Brand Kit template "${tpl}" exports valid CSS with :root block`, () => {
      const kit = createBrandKitFromTemplate(`${tpl}.dev`, tpl);
      const css = exportBrandKitToCss(kit);
      expect(css).toContain(':root {');
      expect(css).toContain('--ds-primary:');
    });
  }

  it('Case 174: Brand Kit CSS patcher appends cleanly to empty CSS file', () => {
    const kit = createBrandKitFromTemplate('empty.dev', 'dark-saas');
    const out = patchBrandKitIntoCssSource('', kit);
    expect(out).toContain('LENSP_BRAND_KIT_START');
    expect(out).toContain('LENSP_BRAND_KIT_END');
  });

  it('Case 175: Brand Kit CSS patcher preserves existing custom rules outside markers', () => {
    const base = `.hero { display: grid; }\n`;
    const kit = createBrandKitFromTemplate('keep.dev', 'dark-saas');
    const out = patchBrandKitIntoCssSource(base, kit);
    expect(out).toContain('.hero { display: grid; }');
  });

  it('Case 176: Brand Kit TSX patcher updates multiple distinct brand colors in one pass', () => {
    const kit = createBrandKitFromTemplate('multi.dev', 'dark-saas');
    kit.colors[0].originalValue = '#3B82F6';
    kit.colors[0].value = '#F59E0B';
    kit.colors[1].originalValue = '#09090B';
    kit.colors[1].value = '#111827';
    const tsx = `<div className="bg-[#09090b]"><button className="bg-[#3b82f6]">Go</button></div>`;
    const res = patchBrandKitColorsInTsxSource(tsx, kit);
    expect(res.replacements).toBe(2);
    expect(res.updated.toLowerCase()).toContain('#f59e0b');
    expect(res.updated.toLowerCase()).toContain('#111827');
  });

  it('Case 177: Brand Kit scanner works on dark app shell (#app)', async () => {
    document.body.innerHTML = `<div id="app" style="background-color:#0f0f0f;color:#f1f1f1"><button style="background-color:#ff0033;color:#fff">Subscribe</button></div>`;
    const kit = await scanWholeSiteBrandKit('yt.local', document);
    expect(kit.colors.length).toBeGreaterThanOrEqual(4);
  });

  it('Case 178: Brand Kit scanner works on light editorial page', async () => {
    document.body.innerHTML = `<main style="background-color:#ffffff;color:#111827"><a style="background-color:#2563eb;color:#ffffff">Read More</a></main>`;
    const kit = await scanWholeSiteBrandKit('blog.local', document);
    expect(kit.colors.length).toBeGreaterThanOrEqual(4);
  });

  it('Case 179: Brand Kit scanner handles completely empty body gracefully', async () => {
    document.body.innerHTML = '';
    const kit = await scanWholeSiteBrandKit('blank.local', document);
    expect(kit.colors.length).toBeGreaterThanOrEqual(3);
  });

  it('Case 180: Brand Kit live apply overwrites previous live style tag without duplicating', () => {
    const kit1 = createBrandKitFromTemplate('dup.dev', 'dark-saas');
    const kit2 = createBrandKitFromTemplate('dup.dev', 'light-minimal');
    applyBrandKitLiveToDocument(kit1, document);
    applyBrandKitLiveToDocument(kit2, document);
    expect(document.querySelectorAll(`#${LENSP_BRAND_STYLE_ID}`).length).toBe(1);
    resetBrandKitLiveFromDocument(document);
  });

  // Cases 181–195: Brand Kit round-trip for 15 diverse hex palettes
  const brandPalettes: [number, string, string][] = [
    [181, '#EF4444', 'Red Studio'],
    [182, '#F97316', 'Orange Coffee'],
    [183, '#F59E0B', 'Amber Craft'],
    [184, '#EAB308', 'Yellow Sun'],
    [185, '#84CC16', 'Lime Fresh'],
    [186, '#22C55E', 'Green Eco'],
    [187, '#10B981', 'Emerald SaaS'],
    [188, '#14B8A6', 'Teal Wave'],
    [189, '#06B6D4', 'Cyan Tech'],
    [190, '#0EA5E9', 'Sky Cloud'],
    [191, '#3B82F6', 'Blue Core'],
    [192, '#6366F1', 'Indigo Dev'],
    [193, '#8B5CF6', 'Violet AI'],
    [194, '#D946EF', 'Fuchsia Art'],
    [195, '#EC4899', 'Pink Creator'],
  ];
  for (const [num, hex, name] of brandPalettes) {
    it(`Case ${num}: Brand Kit export/import round-trip preserves ${name} (${hex})`, () => {
      const kit = createBrandKitFromTemplate(`${num}.dev`, 'dark-saas');
      kit.colors[0].value = hex;
      const css = exportBrandKitToCss(kit);
      const reimported = parseBrandKitFile(`${num}.dev`, 'brand.css', css);
      expect(reimported.colors.some((c) => c.value.toUpperCase() === hex)).toBe(true);
    });
  }

  // =========================================================================
  // GROUP 4 (Cases 196–220): AI Vault, 7 Providers, Quota & Project Registry (25 cases)
  // =========================================================================
  const allProviders: [number, AiProviderId][] = [
    [196, 'gemini'],
    [197, 'openai'],
    [198, 'claude'],
    [199, 'deepseek'],
    [200, 'grok'],
    [201, 'qwen'],
    [202, 'openrouter'],
  ];
  for (const [num, pid] of allProviders) {
    it(`Case ${num}: AI provider preset "${pid}" exposes valid models & default endpoint`, () => {
      const preset = getProviderPreset(pid);
      expect(preset.id).toBe(pid);
      expect(preset.models.length).toBeGreaterThan(0);
      expect(preset.shortName.length).toBeGreaterThan(1);
    });
  }

  it('Case 203: AI_PROVIDER_PRESETS contains all 7 supported providers', () => {
    expect(AI_PROVIDER_PRESETS.length).toBeGreaterThanOrEqual(7);
  });

  it('Case 204: getActiveConnection returns null in web mode', () => {
    expect(getActiveConnection({ ...DEFAULT_AI_VAULT, activeMode: 'web' })).toBeNull();
  });

  it('Case 205: getActiveConnection returns null when API key is missing', () => {
    expect(
      getActiveConnection({ ...DEFAULT_AI_VAULT, activeMode: 'api', activeProvider: 'openai', keys: {} }),
    ).toBeNull();
  });

  it('Case 206: getActiveConnection returns valid config when API key is present', () => {
    const conn = getActiveConnection({
      ...DEFAULT_AI_VAULT,
      activeMode: 'api',
      activeProvider: 'gemini',
      activeModel: 'gemini-2.5-pro',
      keys: { gemini: 'test-key-12345' },
    });
    expect(conn?.provider).toBe('gemini');
    expect(conn?.apiKey).toBe('test-key-12345');
  });

  it('Case 207: resolveActiveModelOption resolves web target cleanly', () => {
    const opt = resolveActiveModelOption({
      ...DEFAULT_AI_VAULT,
      activeMode: 'web',
      activeWebTarget: 'gemini',
    });
    expect(opt.label.length).toBeGreaterThan(1);
  });

  it('Case 208: getWebAiTarget resolves gemini, chatgpt, claude web URLs', () => {
    expect(getWebAiTarget('gemini').baseUrl).toContain('gemini.google.com');
    expect(getWebAiTarget('chatgpt').baseUrl).toContain('chatgpt.com');
    expect(getWebAiTarget('claude').baseUrl).toContain('claude.ai');
  });

  it('Case 209: computeQuotaWindows returns 100% when no requests sent', () => {
    const q = computeQuotaWindows(undefined);
    expect(q.fiveHourPct).toBe(100);
    expect(q.weeklyPct).toBe(100);
  });

  it('Case 210: computeQuotaWindows decreases cleanly with recent requests', () => {
    const now = Date.now();
    const q = computeQuotaWindows({
      requestsInSession: 10,
      requestTimestamps: Array.from({ length: 10 }, (_, i) => now - i * 60_000),
      updatedAt: new Date(now).toISOString(),
    });
    expect(q.fiveHourUsed).toBe(10);
    expect(q.fiveHourPct).toBeLessThan(100);
  });

  it('Case 211: computeQuotaWindows ignores timestamps older than 7 days', () => {
    const old = Date.now() - 8 * 24 * 60 * 60 * 1000;
    const q = computeQuotaWindows({
      requestsInSession: 5,
      requestTimestamps: [old, old - 1000],
      updatedAt: new Date().toISOString(),
    });
    expect(q.weeklyUsed).toBe(0);
    expect(q.fiveHourUsed).toBe(0);
  });

  it('Case 212: createProjectForSite creates unique IDs and binds siteKey', () => {
    const p1 = createProjectForSite('https://trantrongportfolio.pages.dev/');
    const p2 = createProjectForSite('https://trantrongportfolio.pages.dev/', 'My Portfolio');
    expect(p1.id).not.toBe(p2.id);
    expect(p1.siteKey).toBe('trantrongportfolio.pages.dev');
    expect(p2.name).toBe('My Portfolio');
  });

  const siteKeyCases: [number, string, string][] = [
    [213, 'http://localhost:5173/dashboard?tab=1', 'localhost:5173'],
    [214, 'http://127.0.0.1:4175/about', '127.0.0.1:4175'],
    [215, 'https://app.vercel.app/pricing#pro', 'app.vercel.app'],
    [216, 'https://sub.domain.co.uk/path', 'sub.domain.co.uk'],
  ];
  for (const [num, url, expected] of siteKeyCases) {
    it(`Case ${num}: getSiteKey("${url}") -> "${expected}"`, () => {
      expect(getSiteKey(url)).toBe(expected);
    });
  }

  const restrictedCases: [number, string, boolean][] = [
    [217, 'chrome://settings', true],
    [218, 'about:blank', true],
    [219, 'https://sub.accounts.google.com/auth', true],
    [220, 'https://youtube.com/watch?v=123', false],
  ];
  for (const [num, url, expected] of restrictedCases) {
    it(`Case ${num}: isAutoRestrictedSite("${url}") -> ${expected}`, () => {
      expect(isAutoRestrictedSite(url)).toBe(expected);
    });
  }

  // =========================================================================
  // GROUP 5 (Cases 221–245): DomPreviewEngine 22-Property & Preset Stress (25 cases)
  // =========================================================================
  const domPropCases: [number, SupportedCssProperty, string][] = [
    [221, 'color', 'rgb(255, 255, 255)'],
    [222, 'backgroundColor', 'rgb(245, 158, 11)'],
    [223, 'padding', '20px'],
    [224, 'gap', '16px'],
    [225, 'borderRadius', '16px'],
    [226, 'boxShadow', '0 10px 28px rgba(0, 0, 0, 0.26)'],
    [227, 'fontSize', '20px'],
    [228, 'fontWeight', '700'],
    [229, 'fontStyle', 'italic'],
    [230, 'textAlign', 'center'],
    [231, 'width', '320px'],
    [232, 'maxWidth', '672px'],
    [233, 'height', '48px'],
    [234, 'display', 'flex'],
    [235, 'flexDirection', 'column'],
    [236, 'justifyContent', 'center'],
    [237, 'alignItems', 'center'],
    [238, 'opacity', '0.85'],
    [239, 'border', '2px solid rgb(59, 130, 246)'],
    [240, 'transition', 'all 300ms ease'],
  ];
  for (const [num, prop, val] of domPropCases) {
    it(`Case ${num}: DomPreviewEngine apply & clean revert for "${prop}"`, () => {
      document.body.innerHTML = `<div id="t-${num}">Target</div>`;
      const engine = new DomPreviewEngine();
      const applied = engine.apply(`#t-${num}`, prop, val, document);
      expect(applied).not.toBeNull();
      expect(engine.revert(`#t-${num}`, prop, document)).toBe(true);
    });
  }

  it('Case 241: All BLUR_PRESETS expose valid twClass and cssValue', () => {
    expect(BLUR_PRESETS.length).toBeGreaterThanOrEqual(5);
    for (const b of BLUR_PRESETS) {
      expect(b.twClass).toContain('backdrop-blur');
    }
  });

  it('Case 242: Switching across all 5 Hover presets on same node leaves single clean attribute', () => {
    document.body.innerHTML = `<button id="hv">Hover</button>`;
    const engine = new DomPreviewEngine();
    for (const h of HOVER_EFFECT_PRESETS) {
      engine.apply('#hv', 'hoverEffect', h.id, document);
    }
    expect(engine.resetAll()).toBe(1);
    expect(document.getElementById('hv')?.getAttribute('data-lensp-hover')).toBeNull();
  });

  it('Case 243: Switching across all 6 Motion presets detects each preset cleanly', () => {
    for (const m of MOTION_PRESETS) {
      const css = m.buildCssAnimation(m.defaultDurationMs, 'ease-out');
      expect(detectMotionPresetFromCss(css)).toBe(m.id);
    }
  });

  it('Case 244: replayAnimation returns false safely on missing selector', () => {
    const engine = new DomPreviewEngine();
    expect(engine.replayAnimation('#does-not-exist', document)).toBe(false);
  });

  it('Case 245: Temporary preview works across glass, hover-lift, hover-scale, hover-glow, hover-shimmer, motion', () => {
    document.body.innerHTML = `<button id="tp">Test</button>`;
    const engine = new DomPreviewEngine();
    const kinds = ['glass', 'hover-lift', 'hover-scale', 'hover-glow', 'hover-shimmer', 'motion'] as const;
    for (const previewKind of kinds) {
      engine.startTemporaryPreview(
        '#tp',
        previewKind === 'motion'
          ? { previewKind, previewAnimation: 'lensp-fade-up 400ms ease both' }
          : { previewKind },
        document,
      );
      engine.clearTemporaryPreview();
    }
    expect(document.getElementById('tp')?.getAttribute('data-lensp-temp-preview')).toBeNull();
  });

  // =========================================================================
  // GROUP 6 (Cases 246–270): Selector, Breadcrumbs, Labels & Prompt/JSON Export (25 cases)
  // =========================================================================
  it('Case 246: buildBreadcrumbChain builds full ancestor path up to body', () => {
    document.body.innerHTML = `<main id="home"><section id="about"><article class="card"><p>Hi</p></article></section></main>`;
    const p = document.querySelector('p')!;
    const chain = buildBreadcrumbChain(p);
    expect(chain.length).toBeGreaterThanOrEqual(4);
    expect(chain[chain.length - 1].depthFromTarget).toBe(0);
  });

  it('Case 247: generateStableSelector skips React :r0: random IDs', () => {
    document.body.innerHTML = `<div><input id=":r0:" type="text" /></div>`;
    const sel = generateStableSelector(document.querySelector('input')!);
    expect(sel).not.toContain(':r0:');
  });

  it('Case 248: generateStableSelector resolves unique element in 5 identical siblings', () => {
    document.body.innerHTML = `<ul><li>1</li><li>2</li><li>3</li><li>4</li><li>5</li></ul>`;
    const fourth = document.querySelectorAll('li')[3];
    const sel = generateStableSelector(fourth);
    expect(document.querySelector(sel)).toBe(fourth);
  });

  const friendlyTagCases: [number, string, string][] = [
    [249, '<button>Save</button>', 'Save'],
    [250, '<a href="#">Pricing</a>', 'Pricing'],
    [251, '<h1>Welcome</h1>', 'Welcome'],
    [252, '<input placeholder="Email" />', 'Email'],
    [253, '<img alt="Hero Banner" />', 'Hero Banner'],
    [254, '<nav aria-label="Primary Nav"></nav>', 'Primary Nav'],
  ];
  for (const [num, html, expectedSub] of friendlyTagCases) {
    it(`Case ${num}: buildFriendlyLabel extracts meaningful label from ${html}`, () => {
      document.body.innerHTML = html;
      const el = document.body.firstElementChild!;
      expect(buildFriendlyLabel(el)).toContain(expectedSub);
    });
  }

  it('Case 255: extractTextSnippet collapses multiline whitespace', () => {
    document.body.innerHTML = `<p>  Hello\n\n   Kuro\t\tStudio  </p>`;
    expect(extractTextSnippet(document.querySelector('p')!, 80)).toBe('Hello Kuro Studio');
  });

  it('Case 256: buildComponentDragSnippet includes selector and tagName', () => {
    const snippet = buildComponentDragSnippet({
      identity: {
        friendlyLabel: "Button 'Start'",
        tagName: 'button',
        selector: '#hero > button',
        textSnippet: 'Start',
      },
      computedSummary: {
        color: '#fff',
        backgroundColor: '#3b82f6',
        padding: '10px 20px',
        gap: '8px',
        borderRadius: '12px',
        boxShadow: 'none',
        fontSize: '14px',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'center',
        width: '120px',
        maxWidth: 'none',
        height: '40px',
        display: 'inline-flex',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: '1',
        backdropFilter: 'none',
        border: 'none',
        transition: 'none',
        animation: 'none',
        hoverEffect: 'none',
      },
      classNames: ['btn', 'primary'],
      rect: { top: 0, left: 0, width: 120, height: 40 },
      breadcrumbs: [],
      pageUrl: 'https://demo.dev',
    });
    expect(snippet).toContain('#hero > button');
    expect(snippet).toContain('120px');
  });

  it('Case 257: buildMultiComponentDragSnippet lists all selected components', () => {
    const item = {
      identity: {
        friendlyLabel: 'Card 1',
        tagName: 'div',
        selector: '.card-1',
        textSnippet: 'Card 1',
      },
      computedSummary: {
        width: '300px',
        height: '180px',
        backgroundColor: '#18181b',
        color: '#ffffff',
        padding: '16px',
        gap: '8px',
        borderRadius: '12px',
        fontSize: '14px',
      } as never,
      classNames: ['card-1'],
      rect: { top: 0, left: 0, width: 300, height: 180 },
      breadcrumbs: [],
      pageUrl: 'https://demo.dev',
    };
    const snippet = buildMultiComponentDragSnippet([
      item,
      { ...item, identity: { ...item.identity, friendlyLabel: 'Card 2', selector: '.card-2' } },
    ]);
    expect(snippet).toContain('.card-1');
    expect(snippet).toContain('.card-2');
  });

  it('Case 258: buildAiMarkdownPrompt distinguishes READY vs DRAFT status', () => {
    const md = buildAiMarkdownPrompt([
      makeSpec('a', 'padding', '16px', 'ready'),
      makeSpec('b', 'gap', '12px', 'draft'),
    ]);
    expect(md).toContain('(READY)');
    expect(md).toContain('(DRAFT)');
  });

  it('Case 259: buildJsonExport handles empty array cleanly', () => {
    expect(JSON.parse(buildJsonExport([]))).toEqual([]);
  });

  // Cases 260–270: Prompt export with 11 different CSS properties
  const promptPropCases: [number, SupportedCssProperty, string][] = [
    [260, 'color', '#f59e0b'],
    [261, 'backgroundColor', '#18181b'],
    [262, 'padding', '24px'],
    [263, 'gap', '12px'],
    [264, 'borderRadius', '24px'],
    [265, 'boxShadow', '0 10px 28px rgba(0, 0, 0, 0.26)'],
    [266, 'fontSize', '36px'],
    [267, 'opacity', '0.8'],
    [268, 'backdropFilter', 'blur(12px)'],
    [269, 'animation', 'lensp-fade-up 500ms ease both'],
    [270, 'hoverEffect', 'lift'],
  ];
  for (const [num, prop, val] of promptPropCases) {
    it(`Case ${num}: buildAiMarkdownPrompt & buildJsonExport serialize "${prop}" cleanly`, () => {
      const spec = makeSpec(String(num), prop, val);
      const md = buildAiMarkdownPrompt([spec]);
      const parsed = JSON.parse(buildJsonExport([spec]));
      expect(md).toContain(`#el-${num}`);
      expect(parsed[0].changes[0].property).toBe(prop);
    });
  }

  // =========================================================================
  // GROUP 7 (Cases 271–290): Adversarial Security & Storage Persistence (20 cases)
  // =========================================================================
  const mockEnv = { GITHUB_CLIENT_ID: 'cid', GITHUB_CLIENT_SECRET: 'csec' };

  it('Case 271: OAuth returns 500 if GITHUB_CLIENT_ID secret is missing', async () => {
    const req = new Request('https://lensp-github-oauth.trantrong.workers.dev/auth/github');
    const res = await oauthWorker.fetch(req, { GITHUB_CLIENT_ID: '', GITHUB_CLIENT_SECRET: '' });
    expect(res.status).toBe(500);
  });

  it('Case 272: OAuth callback rejects missing cookie header with 403', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=123&state=abc',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.status).toBe(403);
  });

  it('Case 273: OAuth callback rejects corrupted cookie JSON with 403', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=123&state=abc',
      { headers: { cookie: 'lensp_oauth_ctx=%7Bbad-json' } },
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.status).toBe(403);
  });

  const maliciousOrigins: [number, string][] = [
    [274, 'data:text/html,<script>alert(1)</script>'],
    [275, 'file:///etc/passwd'],
    [276, 'ftp://evil.com'],
    [277, '//evil.com'],
    [278, 'http://192.168.1.10:3000'],
  ];
  for (const [num, badOrigin] of maliciousOrigins) {
    it(`Case ${num}: OAuth rejects disallowed opener origin "${badOrigin}"`, async () => {
      const req = new Request(
        `https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=${encodeURIComponent(badOrigin)}`,
      );
      const res = await oauthWorker.fetch(req, mockEnv);
      const setCookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
      expect(setCookie).toContain('"origin":null');
    });
  }

  it('Case 279: OAuth callback always sets Cache-Control: no-store & X-Content-Type-Options: nosniff', async () => {
    const req = new Request('https://lensp-github-oauth.trantrong.workers.dev/auth/callback');
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('Case 280: OAuth callback clears state cookie with Max-Age=0 on failure', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=1&state=wrong',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('Case 281: OAuth callback allows http://127.0.0.1:4175 local preview server', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=http%3A%2F%2F127.0.0.1%3A4175',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    const setCookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
    expect(setCookie).toContain('"origin":"http://127.0.0.1:4175"');
  });

  it('Case 282: OAuth callback omits opener postMessage when origin is null (manual copy fallback)', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ access_token: 'gho_fallback_tok' }), {
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    try {
      const cookieVal = encodeURIComponent(JSON.stringify({ state: 'st3', origin: null }));
      const req = new Request(
        'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=ok&state=st3',
        { headers: { cookie: `lensp_oauth_ctx=${cookieVal}` } },
      );
      const res = await oauthWorker.fetch(req, mockEnv);
      const html = await res.text();
      expect(html).toContain('const targetOrigin = null;');
      expect(html).toContain('Copy your token below');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 283: Storage persists and reloads selected locale cleanly', async () => {
    await saveLocale('ja');
    expect(await loadLocale()).toBe('ja');
    await saveLocale('en');
    expect(await loadLocale()).toBe('en');
  });

  it('Case 284: Storage persists and reloads GitHubConfig including Safe PR publishMode', async () => {
    await saveGitHubConfig({
      token: 'tok_test',
      oauthWorkerUrl: 'https://lensp-github-oauth.trantrong.workers.dev',
      siteRepos: {
        'trantrongportfolio.pages.dev': {
          owner: 'trongtd04',
          repo: 'portfolio-trongmini',
          branch: 'main',
          publishMode: 'pr',
        },
      },
    });
    const loaded = await loadGitHubConfig();
    expect(loaded.siteRepos['trantrongportfolio.pages.dev']?.publishMode).toBe('pr');
    expect(loaded.siteRepos['trantrongportfolio.pages.dev']?.repo).toBe('portfolio-trongmini');
  });

  it('Case 285: Storage saves and clears ChangeQueue cleanly', async () => {
    await saveChangeQueue('https://demo.dev/', [makeSpec('q1', 'padding', '16px')]);
    expect((await loadChangeQueue('https://demo.dev/')).length).toBe(1);
    await saveChangeQueue('https://demo.dev/', []);
    expect((await loadChangeQueue('https://demo.dev/')).length).toBe(0);
  });

  it('Case 286: Storage persists Brand Kit per siteKey without cross-site collision', async () => {
    const k1 = createBrandKitFromTemplate('site-a.dev', 'dark-saas');
    const k2 = createBrandKitFromTemplate('site-b.dev', 'light-minimal');
    await saveBrandKit('site-a.dev', k1);
    await saveBrandKit('site-b.dev', k2);
    expect((await loadBrandKit('site-a.dev'))?.colors[0].value).toBe(k1.colors[0].value);
    expect((await loadBrandKit('site-b.dev'))?.colors[1].value).toBe(k2.colors[1].value);
  });

  it('Case 287: Storage ProjectRegistry trims message history to last 40 messages', async () => {
    const proj = createProjectForSite('https://trim.dev/');
    proj.messages = Array.from({ length: 55 }, (_, i) => ({
      id: `m_${i}`,
      role: 'user' as const,
      content: `Msg ${i}`,
      createdAt: new Date().toISOString(),
    }));
    await saveProjectRegistry({
      projects: { [proj.id]: proj },
      siteBindings: { 'trim.dev': proj.id },
      disabledSites: {},
    });
    const loaded = await loadProjectRegistry();
    expect(loaded.projects[proj.id].messages.length).toBe(40);
    expect(loaded.projects[proj.id].messages[39].content).toBe('Msg 54');
  });

  it('Case 288: Storage ProjectRegistry caps retained base64 images to last 4 messages', async () => {
    const proj = createProjectForSite('https://imgcap.dev/');
    proj.messages = Array.from({ length: 8 }, (_, i) => ({
      id: `img_${i}`,
      role: 'assistant' as const,
      content: `Image ${i}`,
      images: [`data:image/png;base64,AAA${i}`],
      createdAt: new Date().toISOString(),
    }));
    await saveProjectRegistry({
      projects: { [proj.id]: proj },
      siteBindings: { 'imgcap.dev': proj.id },
      disabledSites: {},
    });
    const loaded = await loadProjectRegistry();
    const withImgs = loaded.projects[proj.id].messages.filter((m) => (m.images?.length ?? 0) > 0);
    expect(withImgs.length).toBe(4);
  });

  it('Case 289: SHADOW_GLOW_PRESETS contains distinct None, Soft, Elevated, Deep, and 3 Glow colors', () => {
    expect(SHADOW_GLOW_PRESETS.length).toBe(7);
    expect(new Set(SHADOW_GLOW_PRESETS.map((s) => s.id)).size).toBe(7);
  });

  it('Case 290: Quick effect suggestions never return empty array for unknown custom web-component tag', () => {
    expect(getQuickEffectSuggestions('my-custom-widget').length).toBeGreaterThan(0);
  });

  // =========================================================================
  // GROUP 8 (Cases 291–300): 10 Full End-to-End Simulated User Journeys
  // =========================================================================
  it('Case 291: E2E Journey — Canva-style EN user styles CTA & exports AI Markdown prompt', () => {
    document.body.innerHTML = `<section id="hero"><button class="rounded bg-[#3b82f6]">Start Free</button></section>`;
    const btn = document.querySelector('button')!;
    const sel = generateStableSelector(btn);
    const engine = new DomPreviewEngine();
    engine.apply(sel, 'borderRadius', '24px', document);
    engine.apply(sel, 'hoverEffect', 'lift', document);
    const md = buildAiMarkdownPrompt([makeSpec('j1', 'borderRadius', '24px', 'ready')]);
    expect(md).toContain('24px');
    expect(engine.resetAll()).toBe(1);
  });

  it('Case 292: E2E Journey — Vietnamese PM switches to VI, edits Brand Kit & exports .css', async () => {
    await saveLocale('vi');
    expect(translate('vi', 'brandKitTitle')).toBe('Phong cách');
    const kit = createBrandKitFromTemplate('pm.vn', 'dark-saas');
    kit.colors[0].value = '#F59E0B';
    const css = exportBrandKitToCss(kit);
    expect(css).toContain('#F59E0B');
  });

  it('Case 293: E2E Journey — Japanese designer patches React App.tsx + Brand Kit CSS', () => {
    const app = `<a className="rounded bg-[#3b82f6] px-4 py-2">予約する</a>`;
    const patchedApp = patchSourceAuto('src/App.tsx', app, {
      tagName: 'a',
      textSnippet: '予約する',
      existingClasses: ['rounded', 'bg-[#3b82f6]'],
      changes: [{ property: 'borderRadius', cssAfter: '24px' }],
    });
    expect(patchedApp.updated).toContain('rounded-3xl');
    const kit = createBrandKitFromTemplate('jp.dev', 'dark-saas');
    const patchedCss = patchBrandKitIntoCssSource('@import "tailwindcss";\n', kit);
    expect(patchedCss).toContain('LENSP_BRAND_KIT_START');
  });

  it('Case 294: E2E Journey — Cloudflare Pages static HTML + external CSS site sync', () => {
    const html = `<div class="about-copy"><p>I live in Can Tho</p></div>`;
    const css = `.about-copy { max-width: 600px; }\n`;
    const r1 = patchSourceAuto('index.html', html, {
      tagName: 'p',
      textSnippet: 'I live in Can Tho',
      existingClasses: [],
      changes: [{ property: 'fontSize', cssAfter: '21px' }],
    });
    const r2 = patchSourceAuto('styles.css', css, {
      selector: 'div.about-copy',
      tagName: 'div',
      textSnippet: '',
      existingClasses: ['about-copy'],
      changes: [{ property: 'maxWidth', cssAfter: '680px' }],
    });
    expect(r1.appliedCount).toBe(1);
    expect(r2.appliedCount).toBe(1);
    expect(r2.updated).toContain('max-width: 680px;');
  });

  it('Case 295: E2E Journey — Rapid 5-property edit + reverse 1-by-1 Undo restores exact original DOM', () => {
    document.body.innerHTML = `<div id="undo-box" style="padding: 8px; opacity: 1">Box</div>`;
    const engine = new DomPreviewEngine();
    const ops: [SupportedCssProperty, string][] = [
      ['padding', '24px'],
      ['gap', '12px'],
      ['borderRadius', '16px'],
      ['opacity', '0.7'],
      ['hoverEffect', 'glow'],
    ];
    for (const [p, v] of ops) engine.apply('#undo-box', p, v, document);
    for (const [p] of [...ops].reverse()) engine.revert('#undo-box', p, document);
    const el = document.getElementById('undo-box') as HTMLElement;
    expect(el.style.padding).toBe('8px');
    expect(el.style.gap).toBe('');
    expect(el.getAttribute('data-lensp-hover')).toBeNull();
  });

  it('Case 296: E2E Journey — Korean creator imports Figma JSON tokens & re-themes TSX', () => {
    const json = JSON.stringify({ color: { primary: { $value: '#FF5500' } } });
    const kit = parseBrandKitFile('kr.dev', 'figma.json', json);
    kit.colors[0].originalValue = '#3B82F6';
    const tsx = `<button className="bg-[#3b82f6]">시작하기</button>`;
    const res = patchBrandKitColorsInTsxSource(tsx, kit);
    expect(res.updated.toLowerCase()).toContain('#ff5500');
  });

  it('Case 297: E2E Journey — Chinese dev edits Auto Layout Flex & syncs to JSX', () => {
    const jsx = `<div className="block gap-2">导航栏</div>`;
    const res = patchSourceAuto('src/Nav.jsx', jsx, {
      tagName: 'div',
      textSnippet: '导航栏',
      existingClasses: ['block', 'gap-2'],
      changes: [
        { property: 'display', cssAfter: 'flex' },
        { property: 'gap', cssAfter: '16px' },
      ],
    });
    expect(res.updated).toContain('flex');
    expect(res.updated).toContain('gap-4');
  });

  it('Case 298: E2E Journey — Spanish user switches to ES, checks Confirm Live & PR labels', () => {
    expect(translate('es', 'confirmActionLive')).toBe('Publicar');
    expect(translate('es', 'confirmActionPr')).toBe('Abrir PR');
    expect(getLocaleMeta('es').speechLang).toBe('es-ES');
  });

  it('Case 299: E2E Journey — Computer-Use agent selects Marquee group and generates JSON export', () => {
    const specs = [
      makeSpec('c1', 'borderRadius', '16px', 'ready'),
      makeSpec('c2', 'padding', '20px', 'ready'),
      makeSpec('c3', 'gap', '12px', 'ready'),
    ];
    const parsed = JSON.parse(buildJsonExport(specs));
    expect(parsed.length).toBe(3);
    expect(parsed.every((s: UIChangeSpec) => s.status === 'ready')).toBe(true);
  });

  it('Case 300: E2E Journey — Full clean teardown leaves zero orphan LensP style tags or hover attrs', () => {
    document.body.innerHTML = `<button id="final-btn">Launch</button>`;
    const engine = new DomPreviewEngine();
    const kit = createBrandKitFromTemplate('launch.dev', 'dark-saas');
    applyBrandKitLiveToDocument(kit, document);
    engine.apply('#final-btn', 'hoverEffect', 'shimmer', document);
    engine.apply('#final-btn', 'animation', 'lensp-pulse-glow 2.4s ease-in-out infinite', document);
    engine.resetAll();
    resetBrandKitLiveFromDocument(document);
    expect(document.getElementById(LENSP_BRAND_STYLE_ID)).toBeNull();
    expect(document.getElementById('final-btn')?.getAttribute('data-lensp-hover')).toBeNull();
  });
});
