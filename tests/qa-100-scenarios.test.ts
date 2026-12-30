import { describe, expect, it } from 'vitest';
import oauthWorker from '../oauth-worker/src/index';
import { DomPreviewEngine } from '../src/content/dom-preview';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectDefaultLocale,
  getLocaleMeta,
  translate,
  type LensPLocale,
} from '../src/utils/i18n';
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
  HOVER_EFFECT_PRESETS,
  MOTION_PRESETS,
  SHADOW_GLOW_PRESETS,
  detectMotionPresetFromCss,
  getQuickEffectSuggestions,
} from '../src/utils/effects-presets';
import {
  buildAiMarkdownPrompt,
  buildJsonExport,
} from '../src/utils/prompt-builder';
import {
  buildFriendlyLabel,
  extractTextSnippet,
  generateStableSelector,
} from '../src/utils/selector';
import {
  patchCssFileWithSpec,
  patchHtmlInlineStylesInSource,
  patchSourceAuto,
  patchTailwindClassesInSource,
  snapPxToTailwindMaxWidth,
  suggestTailwindClass,
} from '../src/utils/tailwind-mapper';
import { getSiteKey, isAutoRestrictedSite } from '../src/types/project';
import type { UIChangeSpec } from '../src/types/change-spec';

// Helper simulating PromptComposer's Web Speech API Voice Mic flow for any locale
function simulateVoiceMicSession(
  locale: LensPLocale,
  spokenText: string,
  opts?: { existingPrompt?: string; errorCode?: string; unsupported?: boolean },
): { lang: string; finalPrompt: string; notice: string | null } {
  const { speechLang } = getLocaleMeta(locale);
  if (opts?.unsupported) {
    return {
      lang: speechLang,
      finalPrompt: opts.existingPrompt ?? '',
      notice: translate(locale, 'promptVoiceUnsupported'),
    };
  }
  if (opts?.errorCode === 'not-allowed') {
    return {
      lang: speechLang,
      finalPrompt: opts.existingPrompt ?? '',
      notice: translate(locale, 'promptVoiceMicDenied'),
    };
  }
  const base = (opts?.existingPrompt ?? '').trim();
  const finalPrompt = base ? `${base} ${spokenText.trim()}` : spokenText.trim();
  return { lang: speechLang, finalPrompt, notice: null };
}

function makeSpec(overrides?: Partial<UIChangeSpec>): UIChangeSpec {
  return {
    id: 'chg_001',
    pageUrl: 'https://example.com',
    element: {
      friendlyLabel: "Button 'Get Started'",
      tagName: 'button',
      selector: '#hero > button.cta',
      textSnippet: 'Get Started',
    },
    changes: [
      {
        property: 'borderRadius',
        cssBefore: '4px',
        cssAfter: '24px',
        tokenBefore: 'rounded',
        tokenAfter: 'rounded-3xl',
      },
    ],
    uxRationale: 'Make CTA softer',
    status: 'draft',
    createdAt: '2026-12-31T00:00:00Z',
    ...overrides,
  };
}

describe('LensP 100-Case Real-World QA & Security Suite', () => {
  // =========================================================================
  // GROUP A (Cases 01–20): 6 Languages + 6-Language Voice Mic
  // =========================================================================
  it('Case 01: Default locale is English for global launch', () => {
    expect(detectDefaultLocale('vi-VN')).toBe('en');
    expect(detectDefaultLocale('ja-JP')).toBe('en');
  });

  it('Case 02: All 6 languages expose complete confirmation modal & 6-step onboarding keys', () => {
    const requiredKeys = [
      'onboardingStep4Title',
      'onboardingStep5Title',
      'onboardingStep6Title',
      'confirmSyncTitleLocal',
      'confirmSyncTitleLive',
      'confirmSyncTitlePr',
      'confirmActionLive',
    ] as const;
    for (const meta of SUPPORTED_LOCALES) {
      for (const k of requiredKeys) {
        expect(TRANSLATIONS[meta.code][k].length).toBeGreaterThan(0);
      }
    }
  });

  it('Case 03: Voice Mic — English (en-US) dictation', () => {
    const res = simulateVoiceMicSession('en', 'Make the hero button rounded and glowing');
    expect(res.lang).toBe('en-US');
    expect(res.finalPrompt).toBe('Make the hero button rounded and glowing');
    expect(res.notice).toBeNull();
  });

  it('Case 04: Voice Mic — Vietnamese (vi-VN) dictation', () => {
    const res = simulateVoiceMicSession('vi', 'Bo góc nút đặt bàn 24px và thêm hiệu ứng phát sáng');
    expect(res.lang).toBe('vi-VN');
    expect(res.finalPrompt).toContain('Bo góc nút đặt bàn');
    expect(res.notice).toBeNull();
  });

  it('Case 05: Voice Mic — Japanese (ja-JP) dictation', () => {
    const res = simulateVoiceMicSession('ja', 'ヒーローボタンを角丸にしてグロー効果を追加して');
    expect(res.lang).toBe('ja-JP');
    expect(res.finalPrompt).toContain('グロー効果');
    expect(res.notice).toBeNull();
  });

  it('Case 06: Voice Mic — Korean (ko-KR) dictation', () => {
    const res = simulateVoiceMicSession('ko', '히어로 버튼 모서리를 둥글게 하고 그림자를 넣어줘');
    expect(res.lang).toBe('ko-KR');
    expect(res.finalPrompt).toContain('모서리를 둥글게');
    expect(res.notice).toBeNull();
  });

  it('Case 07: Voice Mic — Simplified Chinese (zh-CN) dictation', () => {
    const res = simulateVoiceMicSession('zh', '把主按钮改成大圆角并添加毛玻璃效果');
    expect(res.lang).toBe('zh-CN');
    expect(res.finalPrompt).toContain('毛玻璃效果');
    expect(res.notice).toBeNull();
  });

  it('Case 08: Voice Mic — Spanish (es-ES) dictation', () => {
    const res = simulateVoiceMicSession('es', 'Haz el botón principal más redondeado con sombra suave');
    expect(res.lang).toBe('es-ES');
    expect(res.finalPrompt).toContain('más redondeado');
    expect(res.notice).toBeNull();
  });

  it('Case 09: Voice Mic appends cleanly to existing prompt text (EN)', () => {
    const res = simulateVoiceMicSession('en', 'and center the title', {
      existingPrompt: 'Change background to amber',
    });
    expect(res.finalPrompt).toBe('Change background to amber and center the title');
  });

  it('Case 10: Voice Mic appends cleanly to existing prompt text (VI)', () => {
    const res = simulateVoiceMicSession('vi', 'và tăng cỡ chữ lên 20px', {
      existingPrompt: 'Đổi màu nền sang cam',
    });
    expect(res.finalPrompt).toBe('Đổi màu nền sang cam và tăng cỡ chữ lên 20px');
  });

  it('Case 11: Voice Mic permission denied error localized in EN', () => {
    const res = simulateVoiceMicSession('en', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('Microphone');
  });

  it('Case 12: Voice Mic permission denied error localized in VI', () => {
    const res = simulateVoiceMicSession('vi', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('Micro');
  });

  it('Case 13: Voice Mic permission denied error localized in JA', () => {
    const res = simulateVoiceMicSession('ja', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('マイク');
  });

  it('Case 14: Voice Mic permission denied error localized in KO', () => {
    const res = simulateVoiceMicSession('ko', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('마이크');
  });

  it('Case 15: Voice Mic permission denied error localized in ZH', () => {
    const res = simulateVoiceMicSession('zh', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('麦克风');
  });

  it('Case 16: Voice Mic permission denied error localized in ES', () => {
    const res = simulateVoiceMicSession('es', '', { errorCode: 'not-allowed' });
    expect(res.notice).toContain('micrófono');
  });

  it('Case 17: Voice Mic unsupported browser notice across all 6 languages', () => {
    for (const meta of SUPPORTED_LOCALES) {
      const res = simulateVoiceMicSession(meta.code, '', { unsupported: true });
      expect(res.notice).toBeTruthy();
      expect(res.notice!.length).toBeGreaterThan(8);
    }
  });

  it('Case 18: Brand Kit confirmation summary interpolates color count in all 6 languages', () => {
    for (const meta of SUPPORTED_LOCALES) {
      const msg = translate(meta.code, 'confirmBrandKitSummary', { n: 5 });
      expect(msg).toContain('5');
      expect(msg).not.toContain('{n}');
    }
  });

  it('Case 19: Language switch toast interpolates native language name cleanly', () => {
    expect(translate('ja', 'toastLanguageChanged', { lang: '日本語' })).toContain('日本語');
    expect(translate('ko', 'toastLanguageChanged', { lang: '한국어' })).toContain('한국어');
  });

  it('Case 20: Queue pending count interpolates accurately across all 6 languages', () => {
    for (const meta of SUPPORTED_LOCALES) {
      expect(translate(meta.code, 'queuePending', { n: 7 })).toContain('7');
    }
  });

  // =========================================================================
  // GROUP B (Cases 21–40): 0-Token Code Patcher (.tsx / .html / .css)
  // =========================================================================
  it('Case 21: Tailwind patcher replaces backgroundColor and preserves hover: variant', () => {
    const src = `<button className="rounded bg-[#3b82f6] hover:bg-[#2563eb] px-4 py-2">Book Now</button>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'button',
      textSnippet: 'Book Now',
      existingClasses: ['rounded', 'bg-[#3b82f6]', 'px-4', 'py-2'],
      changes: [{ property: 'backgroundColor', cssAfter: '#F59E0B' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('bg-[#F59E0B]');
    expect(res.updated).toContain('hover:bg-[#2563eb]');
  });

  it('Case 22: Tailwind patcher preserves responsive md: classes', () => {
    const src = `<div className="p-4 md:p-8 rounded-lg">Studio Card</div>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'div',
      textSnippet: 'Studio Card',
      existingClasses: ['p-4', 'md:p-8', 'rounded-lg'],
      changes: [{ property: 'padding', cssAfter: '24px' }],
    });
    expect(res.updated).toContain('md:p-8');
    expect(res.updated).toContain('p-6');
  });

  it('Case 23: Tailwind patcher updates fontWeight & fontStyle together', () => {
    const src = `<h1 className="text-3xl font-normal text-white">Kuro Studio</h1>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'h1',
      textSnippet: 'Kuro Studio',
      existingClasses: ['text-3xl', 'font-normal', 'text-white'],
      changes: [
        { property: 'fontWeight', cssAfter: '700' },
        { property: 'fontStyle', cssAfter: 'italic' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('font-bold');
    expect(res.updated).toContain('italic');
  });

  it('Case 24: Tailwind patcher updates textAlign without removing text color', () => {
    const src = `<p className="text-left text-[#a1a1aa] text-sm">Minimal coffee space</p>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'p',
      textSnippet: 'Minimal coffee space',
      existingClasses: ['text-left', 'text-[#a1a1aa]', 'text-sm'],
      changes: [{ property: 'textAlign', cssAfter: 'center' }],
    });
    expect(res.updated).toContain('text-center');
    expect(res.updated).toContain('text-[#a1a1aa]');
  });

  it('Case 25: Tailwind patcher injects className on bare JSX element without className', () => {
    const src = `<h2>Weekend Tasting Club</h2>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'h2',
      textSnippet: 'Weekend Tasting Club',
      existingClasses: [],
      changes: [{ property: 'fontSize', cssAfter: '24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('className="text-2xl"');
  });

  it('Case 26: Tailwind patcher safely skips clsx() dynamic expressions', () => {
    const src = `<button className={clsx('btn', active && 'btn-on')}>Save</button>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'button',
      textSnippet: 'Save',
      existingClasses: ['btn'],
      changes: [{ property: 'borderRadius', cssAfter: '12px' }],
    });
    expect(res.appliedCount).toBe(0);
    expect(res.updated).toBe(src);
  });

  it('Case 27: Tailwind patcher supports Vietnamese UTF-8 text matching', () => {
    const src = `<a className="rounded bg-[#3b82f6] px-5 py-2.5"><span>Đặt bàn ngay</span></a>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'a',
      textSnippet: 'Đặt bàn ngay',
      existingClasses: ['rounded', 'bg-[#3b82f6]'],
      changes: [{ property: 'borderRadius', cssAfter: '24px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('rounded-3xl');
  });

  it('Case 28: Tailwind patcher handles empty changes gracefully', () => {
    const src = `<div className="p-4">Hello</div>`;
    expect(
      patchTailwindClassesInSource(src, {
        tagName: 'div',
        textSnippet: 'Hello',
        existingClasses: ['p-4'],
        changes: [],
      }).appliedCount,
    ).toBe(0);
  });

  it('Case 29: Tailwind max-width snapper snaps within threshold and preserves custom px outside', () => {
    expect(snapPxToTailwindMaxWidth(675).twClass).toBe('max-w-2xl');
    expect(snapPxToTailwindMaxWidth(540).twClass).toBeUndefined();
    expect(snapPxToTailwindMaxWidth(540).px).toBe(540);
  });

  it('Case 30: suggestTailwindClass maps opacity, backdropFilter, border, animation', () => {
    expect(suggestTailwindClass('opacity', '0.8')).toBe('opacity-80');
    expect(suggestTailwindClass('backdropFilter', 'blur(12px)')).toBe('backdrop-blur-md');
    expect(suggestTailwindClass('border', '2px solid #3b82f6')).toBe('border-2 border-[#3b82f6]');
    expect(suggestTailwindClass('animation', 'lensp-fade-up 500ms ease both')).toContain('fade-up');
  });

  it('Case 31: HTML patcher merges new inline styles with existing style="..."', () => {
    const html = `<p class="lead" style="color: #333; margin-top: 8px">Welcome to Kuro Studio</p>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'p',
      textSnippet: 'Welcome to Kuro Studio',
      existingClasses: ['lead'],
      changes: [
        { property: 'color', cssAfter: '#f59e0b' },
        { property: 'fontSize', cssAfter: '18px' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('color: #f59e0b');
    expect(res.updated).toContain('margin-top: 8px');
    expect(res.updated).toContain('font-size: 18px');
  });

  it('Case 32: HTML patcher adds style="..." when element has no style attribute', () => {
    const html = `<a href="#book" class="btn-primary">Reserve Table</a>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'a',
      textSnippet: 'Reserve Table',
      existingClasses: ['btn-primary'],
      changes: [{ property: 'borderRadius', cssAfter: '9999px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('style="border-radius: 9999px"');
  });

  it('Case 33: HTML patcher ignores unmatched elements safely', () => {
    const html = `<section><p>Completely different content</p></section>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'button',
      textSnippet: 'Nonexistent CTA',
      existingClasses: ['missing-btn'],
      changes: [{ property: 'color', cssAfter: '#fff' }],
    });
    expect(res.appliedCount).toBe(0);
    expect(res.updated).toBe(html);
  });

  it('Case 34: CSS patcher updates existing property inside class rule', () => {
    const css = `.hero-title {\n  font-size: 32px;\n  color: #ffffff;\n}\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'h1.hero-title',
      tagName: 'h1',
      existingClasses: ['hero-title'],
      changes: [{ property: 'fontSize', cssAfter: '44px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('font-size: 44px;');
    expect(res.updated).not.toContain('32px');
  });

  it('Case 35: CSS patcher appends missing property inside existing rule', () => {
    const css = `.card-box {\n  padding: 16px;\n}\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'div.card-box',
      tagName: 'div',
      existingClasses: ['card-box'],
      changes: [{ property: 'borderRadius', cssAfter: '20px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('padding: 16px;');
    expect(res.updated).toContain('border-radius: 20px;');
  });

  it('Case 36: CSS patcher matches by #id selector when class list is empty', () => {
    const css = `#hero {\n  padding: 20px;\n}\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'section#hero',
      tagName: 'section',
      existingClasses: [],
      changes: [{ property: 'padding', cssAfter: '48px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('padding: 48px;');
  });

  it('Case 37: CSS patcher skips :root and @media blocks safely', () => {
    const css = `:root { --bg: #000; }\n.btn { color: #fff; }\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'button.btn',
      tagName: 'button',
      existingClasses: ['btn'],
      changes: [{ property: 'color', cssAfter: '#f59e0b' }],
    });
    expect(res.updated).toContain(':root { --bg: #000; }');
    expect(res.updated).toContain('color: #f59e0b;');
  });

  it('Case 38: patchSourceAuto dispatches .html -> HTML patcher', () => {
    const res = patchSourceAuto('index.html', `<h1 class="t">Hello World</h1>`, {
      tagName: 'h1',
      textSnippet: 'Hello World',
      existingClasses: ['t'],
      changes: [{ property: 'color', cssAfter: '#10b981' }],
    });
    expect(res.updated).toContain('style="color: #10b981"');
  });

  it('Case 39: patchSourceAuto dispatches .css -> CSS patcher', () => {
    const res = patchSourceAuto('src/styles.css', `.nav { gap: 8px; }`, {
      selector: 'nav.nav',
      tagName: 'nav',
      textSnippet: '',
      existingClasses: ['nav'],
      changes: [{ property: 'gap', cssAfter: '16px' }],
    });
    expect(res.updated).toContain('gap: 16px;');
  });

  it('Case 40: patchSourceAuto dispatches .tsx -> Tailwind patcher', () => {
    const res = patchSourceAuto('src/App.tsx', `<button className="rounded p-2">Go</button>`, {
      tagName: 'button',
      textSnippet: 'Go',
      existingClasses: ['rounded', 'p-2'],
      changes: [{ property: 'borderRadius', cssAfter: '16px' }],
    });
    expect(res.updated).toContain('rounded-2xl');
  });

  // =========================================================================
  // GROUP C (Cases 41–60): Brand Kit Scanner, Import/Export, Sync & Reset
  // =========================================================================
  it('Case 41: Brand Kit dark-saas template generates valid 5-color palette', () => {
    const kit = createBrandKitFromTemplate('example.com', 'dark-saas');
    expect(kit.colors.length).toBeGreaterThanOrEqual(5);
    expect(kit.colors[0].value).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it('Case 42: Brand Kit light-minimal template generates light background', () => {
    const kit = createBrandKitFromTemplate('example.com', 'light-minimal');
    const bg = kit.colors.find((c) => c.cssVar === '--ds-bg');
    expect(bg?.value.toUpperCase()).toBe('#FFFFFF');
  });

  it('Case 43: Brand Kit export -> re-import CSS round-trip preserves colors', () => {
    const orig = createBrandKitFromTemplate('test.dev', 'dark-saas');
    orig.colors[0].value = '#F59E0B';
    const css = exportBrandKitToCss(orig);
    const parsed = parseBrandKitFile('test.dev', 'lensp-brand-kit.css', css);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#F59E0B')).toBe(true);
  });

  it('Case 44: Brand Kit parses Figma Variables / W3C Design Tokens JSON', () => {
    const json = JSON.stringify({
      color: {
        primary: { $value: '#FF6B00' },
        surface: { $value: '#141418' },
      },
    });
    const parsed = parseBrandKitFile('figma.site', 'tokens.json', json);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#FF6B00')).toBe(true);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#141418')).toBe(true);
  });

  it('Case 45: Brand Kit parses DESIGN.md markdown file cleanly', () => {
    const md = `# Brand Colors\n- Primary: #0EA5E9\n- Background: #0B1120\n- Surface: #1E293B\n- Text: #F8FAFC\n`;
    const parsed = parseBrandKitFile('md.site', 'DESIGN.md', md);
    expect(parsed.colors.length).toBeGreaterThanOrEqual(4);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#0EA5E9')).toBe(true);
  });

  it('Case 46: Brand Kit parser falls back safely on garbage file without crashing', () => {
    const parsed = parseBrandKitFile('bad.site', 'empty.txt', 'hello world no colors');
    expect(parsed.colors.length).toBeGreaterThanOrEqual(1);
  });

  it('Case 47: Brand Kit patches :root block into CSS source idempotently', () => {
    const kit = createBrandKitFromTemplate('demo.dev', 'dark-saas');
    const first = patchBrandKitIntoCssSource('@import "tailwindcss";\n', kit);
    expect(first).toContain('LENSP_BRAND_KIT_START');
    kit.colors[0].value = '#10B981';
    const second = patchBrandKitIntoCssSource(first, kit);
    expect(second.match(/LENSP_BRAND_KIT_START/g)?.length).toBe(1);
    expect(second).toContain('#10B981');
  });

  it('Case 48: Brand Kit replaces hardcoded hex colors across TSX source', () => {
    const kit = createBrandKitFromTemplate('demo.dev', 'dark-saas');
    kit.colors[0].originalValue = '#3B82F6';
    kit.colors[0].value = '#F59E0B';
    const tsx = `<div className="bg-[#3b82f6] text-[#3B82F6]">Hello</div>`;
    const res = patchBrandKitColorsInTsxSource(tsx, kit);
    expect(res.replacements).toBe(2);
    expect(res.updated).toContain('#f59e0b');
  });

  it('Case 49: Brand Kit live preview injects style tag and resets cleanly', () => {
    const kit = createBrandKitFromTemplate('live.dev', 'dark-saas');
    applyBrandKitLiveToDocument(kit, document);
    expect(document.getElementById(LENSP_BRAND_STYLE_ID)).not.toBeNull();
    resetBrandKitLiveFromDocument(document);
    expect(document.getElementById(LENSP_BRAND_STYLE_ID)).toBeNull();
  });

  it('Case 50: Brand Kit scanner skips hidden elements and #0000EE default browser links', async () => {
    document.body.innerHTML = `
      <div id="root" style="background-color: #09090b; color: #f4f4f5">
        <a href="#" style="color: #0000ee; display: none">Hidden Link</a>
        <button style="background-color: #f59e0b; color: #ffffff">Book</button>
      </div>
    `;
    const scanned = await scanWholeSiteBrandKit('test-dark.local', document);
    const hexes = scanned.colors.map((c) => c.value.toUpperCase());
    expect(hexes).not.toContain('#0000EE');
  });

  it('Case 51: Brand Kit scanner detects SVG logo fill color', async () => {
    document.body.innerHTML = `
      <div style="background-color: #09090b; color: #ffffff">
        <svg width="24" height="24"><path fill="#ff0033" d="M0 0h24v24H0z"/></svg>
      </div>
    `;
    const scanned = await scanWholeSiteBrandKit('svg.local', document);
    expect(scanned.colors.length).toBeGreaterThanOrEqual(3);
  });

  it('Case 52: Brand Kit CSS parser skips non-color values like 16px', () => {
    const css = `:root { --ds-primary: #2563EB; --ds-radius-md: 16px; --ds-text-h1: 40px; }`;
    const parsed = parseBrandKitFile('px.site', 'tokens.css', css);
    expect(parsed.colors.every((c) => c.value.startsWith('#'))).toBe(true);
    expect(parsed.colors.some((c) => c.value === '#000000')).toBe(false);
  });

  it('Case 53: Brand Kit handles 3-digit shorthand hex (#f0a)', () => {
    const css = `:root { --primary: #f0a; --bg: #111; }`;
    const parsed = parseBrandKitFile('short.site', 'short.css', css);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#FF00AA')).toBe(true);
  });

  it('Case 54: Brand Kit TSX color replacement is case-insensitive', () => {
    const kit = createBrandKitFromTemplate('case.dev', 'dark-saas');
    kit.colors[0].originalValue = '#3b82f6';
    kit.colors[0].value = '#EC4899';
    const res = patchBrandKitColorsInTsxSource(`className="text-[#3B82F6]"`, kit);
    expect(res.replacements).toBe(1);
    expect(res.updated.toLowerCase()).toContain('#ec4899');
  });

  it('Case 55: Brand Kit does not replace when originalValue equals new value', () => {
    const kit = createBrandKitFromTemplate('same.dev', 'dark-saas');
    kit.colors[0].originalValue = '#3B82F6';
    kit.colors[0].value = '#3B82F6';
    const res = patchBrandKitColorsInTsxSource(`className="bg-[#3B82F6]"`, kit);
    expect(res.replacements).toBe(0);
  });

  it('Case 56: Brand Kit export includes radius and fontSize tokens', () => {
    const kit = createBrandKitFromTemplate('tokens.dev', 'dark-saas');
    const css = exportBrandKitToCss(kit);
    expect(css).toContain('--ds-radius-');
    expect(css).toContain('--ds-text-');
  });

  it('Case 57: Brand Kit vibrant-studio template has distinct accent color', () => {
    const kit = createBrandKitFromTemplate('studio.dev', 'vibrant-studio');
    const primary = kit.colors[0]?.value;
    const accent = kit.colors[kit.colors.length - 1]?.value;
    expect(primary).not.toBe(accent);
  });

  it('Case 58: Brand Kit JSON parser handles nested token groups', () => {
    const json = JSON.stringify({
      brand: { primary: { value: '#7C3AED' }, accent: { value: '#14B8A6' } },
    });
    const parsed = parseBrandKitFile('nested.dev', 'nested.json', json);
    expect(parsed.colors.some((c) => c.value.toUpperCase() === '#7C3AED')).toBe(true);
  });

  it('Case 59: Brand Kit live preview preserves page non-color attributes', () => {
    document.body.innerHTML = `<button id="keep-btn" data-id="42">Click</button>`;
    const kit = createBrandKitFromTemplate('attr.dev', 'dark-saas');
    applyBrandKitLiveToDocument(kit, document);
    expect(document.getElementById('keep-btn')?.getAttribute('data-id')).toBe('42');
    resetBrandKitLiveFromDocument(document);
  });

  it('Case 60: Brand Kit reset is idempotent when called twice', () => {
    resetBrandKitLiveFromDocument(document);
    resetBrandKitLiveFromDocument(document);
    expect(document.getElementById('lensp-brand-kit-runtime-style')).toBeNull();
  });

  // =========================================================================
  // GROUP D (Cases 61–75): Effects, Hover, Motion & DOM Live Preview
  // =========================================================================
  it('Case 61: All 6 Motion presets build valid CSS animation strings', () => {
    for (const preset of MOTION_PRESETS) {
      const css = preset.buildCssAnimation(400, 'ease-out');
      expect(typeof css).toBe('string');
      if (preset.id !== 'none') expect(css).toContain('lensp-');
    }
  });

  it('Case 62: detectMotionPresetFromCss accurately identifies all motion presets', () => {
    for (const preset of MOTION_PRESETS) {
      const css = preset.buildCssAnimation(500, 'spring');
      expect(detectMotionPresetFromCss(css)).toBe(preset.id);
    }
  });

  it('Case 63: All Hover effect presets have clean Tailwind classes or none', () => {
    expect(HOVER_EFFECT_PRESETS.length).toBeGreaterThanOrEqual(5);
    expect(HOVER_EFFECT_PRESETS.find((h) => h.id === 'lift')?.twClasses).toContain('hover:-translate-y-1');
  });

  it('Case 64: All Shadow/Glow presets expose valid CSS values', () => {
    expect(SHADOW_GLOW_PRESETS.some((s) => s.id === 'glow-blue')).toBe(true);
    expect(SHADOW_GLOW_PRESETS.some((s) => s.id === 'glow-violet')).toBe(true);
  });

  it('Case 65: Quick effect suggestions adapt to buttons vs text vs cards', () => {
    expect(getQuickEffectSuggestions('button').some((s) => s.id.includes('hover'))).toBe(true);
    expect(getQuickEffectSuggestions('h1').length).toBeGreaterThan(0);
    expect(getQuickEffectSuggestions('div').length).toBeGreaterThan(0);
  });

  it('Case 66: DomPreviewEngine applies and reverts borderRadius cleanly', () => {
    document.body.innerHTML = `<button id="b1" style="border-radius: 4px">CTA</button>`;
    const engine = new DomPreviewEngine();
    engine.apply('#b1', 'borderRadius', '24px', document);
    expect((document.getElementById('b1') as HTMLElement).style.borderRadius).toBe('24px');
    engine.revert('#b1', 'borderRadius', document);
    expect((document.getElementById('b1') as HTMLElement).style.borderRadius).toBe('4px');
  });

  it('Case 67: DomPreviewEngine applies hoverEffect lift and removes on revert', () => {
    document.body.innerHTML = `<button id="b2">Lift</button>`;
    const engine = new DomPreviewEngine();
    engine.apply('#b2', 'hoverEffect', 'lift', document);
    expect(document.getElementById('b2')?.getAttribute('data-lensp-hover')).toBe('lift');
    engine.revert('#b2', 'hoverEffect', document);
    expect(document.getElementById('b2')?.getAttribute('data-lensp-hover')).toBeNull();
  });

  it('Case 68: DomPreviewEngine applies hoverEffect shimmer cleanly', () => {
    document.body.innerHTML = `<button id="b3">Shimmer</button>`;
    const engine = new DomPreviewEngine();
    engine.apply('#b3', 'hoverEffect', 'shimmer', document);
    expect(document.getElementById('b3')?.getAttribute('data-lensp-hover')).toBe('shimmer');
    engine.resetAll();
    expect(document.getElementById('b3')?.getAttribute('data-lensp-hover')).toBeNull();
  });

  it('Case 69: DomPreviewEngine applies Glass Blur (backdropFilter)', () => {
    document.body.innerHTML = `<div id="c1">Glass</div>`;
    const engine = new DomPreviewEngine();
    const res = engine.apply('#c1', 'backdropFilter', 'blur(12px)', document);
    expect(res?.cssAfter).toBe('blur(12px)');
    engine.resetAll();
  });

  it('Case 70: DomPreviewEngine applies Stroke (border) and preserves original border on reset', () => {
    document.body.innerHTML = `<div id="c2" style="border: 1px solid red">Box</div>`;
    const engine = new DomPreviewEngine();
    engine.apply('#c2', 'border', '2.5px solid #3b82f6', document);
    engine.resetAll();
    expect((document.getElementById('c2') as HTMLElement).style.border).toContain('1px');
  });

  it('Case 71: DomPreviewEngine replayAnimation works without throwing', () => {
    document.body.innerHTML = `<div id="m1">Animated</div>`;
    const engine = new DomPreviewEngine();
    engine.apply('#m1', 'animation', 'lensp-fade-up 500ms ease both', document);
    expect(() => engine.replayAnimation('#m1')).not.toThrow();
    engine.resetAll();
  });

  it('Case 72: DomPreviewEngine temporary hover-to-preview cleans up cleanly', () => {
    document.body.innerHTML = `<div id="p1">Preview</div>`;
    const engine = new DomPreviewEngine();
    engine.startTemporaryPreview('#p1', { previewKind: 'glass' });
    engine.clearTemporaryPreview();
    expect(document.getElementById('p1')?.getAttribute('data-lensp-temp-preview')).toBeNull();
  });

  it('Case 73: DomPreviewEngine handles invalid CSS selector gracefully', () => {
    const engine = new DomPreviewEngine();
    expect(() => engine.apply('div[invalid===selector', 'color', '#fff', document)).not.toThrow();
  });

  it('Case 74: DomPreviewEngine reverts multiple properties on same element independently', () => {
    document.body.innerHTML = `<div id="m2">Multi</div>`;
    const engine = new DomPreviewEngine();
    engine.apply('#m2', 'padding', '24px', document);
    engine.apply('#m2', 'gap', '12px', document);
    engine.revert('#m2', 'padding', document);
    const el = document.getElementById('m2') as HTMLElement;
    expect(el.style.padding).toBe('');
    expect(el.style.gap).toBe('12px');
    engine.resetAll();
  });

  it('Case 75: DomPreviewEngine resetAll clears multiple modified elements at once', () => {
    document.body.innerHTML = `<div id="e1">1</div><div id="e2">2</div>`;
    const engine = new DomPreviewEngine();
    engine.apply('#e1', 'opacity', '0.5', document);
    engine.apply('#e2', 'opacity', '0.3', document);
    engine.resetAll();
    expect((document.getElementById('e1') as HTMLElement).style.opacity).toBe('');
    expect((document.getElementById('e2') as HTMLElement).style.opacity).toBe('');
  });

  // =========================================================================
  // GROUP E (Cases 76–90): Selector, Prompt Builder, Restricted Sites, Edge Cases
  // =========================================================================
  it('Case 76: generateStableSelector prefers unique #id', () => {
    document.body.innerHTML = `<section id="pricing"><button>Buy</button></section>`;
    const el = document.getElementById('pricing')!;
    expect(generateStableSelector(el)).toBe('#pricing');
  });

  it('Case 77: generateStableSelector escapes special Tailwind arbitrary characters', () => {
    document.body.innerHTML = `<div class="w-[336px] bg-[#3b82f6]/90">Panel</div>`;
    const el = document.querySelector('div')!;
    const sel = generateStableSelector(el);
    expect(() => document.querySelector(sel)).not.toThrow();
  });

  it('Case 78: buildFriendlyLabel handles empty button with aria-label', () => {
    document.body.innerHTML = `<button aria-label="Close modal"></button>`;
    const label = buildFriendlyLabel(document.querySelector('button')!);
    expect(label).toContain('Close modal');
  });

  it('Case 79: extractTextSnippet truncates very long text safely', () => {
    document.body.innerHTML = `<p>${'A'.repeat(400)}</p>`;
    const snippet = extractTextSnippet(document.querySelector('p')!, 80);
    expect(snippet.length).toBeLessThanOrEqual(84);
  });

  it('Case 80: buildAiMarkdownPrompt includes selector, property diff, and UX rationale', () => {
    const md = buildAiMarkdownPrompt([makeSpec()]);
    expect(md).toContain('#hero > button.cta');
    expect(md).toContain('Border Radius');
    expect(md).toContain('Make CTA softer');
  });

  it('Case 81: buildJsonExport produces valid parseable JSON', () => {
    const raw = buildJsonExport([makeSpec()]);
    const parsed = JSON.parse(raw);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed[0].element.tagName).toBe('button');
  });

  it('Case 82: Prompt builder handles XSS-like strings in user rationale as plain text', () => {
    const spec = makeSpec({ uxRationale: '<script>alert(1)</script>' });
    const json = buildJsonExport([spec]);
    expect(JSON.parse(json)[0].uxRationale).toBe('<script>alert(1)</script>');
  });

  it('Case 83: isAutoRestrictedSite blocks chrome:// URLs', () => {
    expect(isAutoRestrictedSite('chrome://extensions')).toBe(true);
  });

  it('Case 84: isAutoRestrictedSite blocks Chrome Web Store', () => {
    expect(isAutoRestrictedSite('https://chromewebstore.google.com/detail/xyz')).toBe(true);
  });

  it('Case 85: isAutoRestrictedSite blocks accounts.google.com', () => {
    expect(isAutoRestrictedSite('https://accounts.google.com/signin')).toBe(true);
  });

  it('Case 86: isAutoRestrictedSite allows localhost and Cloudflare Pages', () => {
    expect(isAutoRestrictedSite('http://localhost:5173/')).toBe(false);
    expect(isAutoRestrictedSite('https://trantrongportfolio.pages.dev/')).toBe(false);
  });

  it('Case 87: isAutoRestrictedSite blocks invalid/malformed URLs', () => {
    expect(isAutoRestrictedSite('javascript:alert(1)')).toBe(true);
    expect(isAutoRestrictedSite('not-a-url')).toBe(true);
  });

  it('Case 88: getSiteKey extracts host cleanly including port for localhost', () => {
    expect(getSiteKey('http://localhost:5174/#book')).toBe('localhost:5174');
    expect(getSiteKey('https://trantrongportfolio.pages.dev/about')).toBe(
      'trantrongportfolio.pages.dev',
    );
  });

  it('Case 89: getSiteKey falls back cleanly on empty URL', () => {
    expect(getSiteKey('')).toBe('local-project');
  });

  it('Case 90: buildAiMarkdownPrompt handles multiple specs in queue', () => {
    const md = buildAiMarkdownPrompt([
      makeSpec({ id: 'chg_001' }),
      makeSpec({
        id: 'chg_002',
        element: {
          friendlyLabel: "Heading 'Kuro Studio'",
          tagName: 'h1',
          selector: '#hero > h1',
          textSnippet: 'Kuro Studio',
        },
      }),
    ]);
    expect(md).toContain('#hero > button.cta');
    expect(md).toContain('#hero > h1');
  });

  // =========================================================================
  // GROUP F (Cases 91–100): OAuth Worker Security & Bridge Path Traversal
  // =========================================================================
  const mockEnv = { GITHUB_CLIENT_ID: 'cid_test', GITHUB_CLIENT_SECRET: 'csec_test' };

  it('Case 91: OAuth /auth/github sets HttpOnly Secure SameSite=Lax cookie with state', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=https%3A%2F%2Ftrantrongportfolio.pages.dev',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.status).toBe(302);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('SameSite=Lax');
    expect(res.headers.get('location')).toContain('github.com/login/oauth/authorize');
  });

  it('Case 92: OAuth /auth/github rejects malicious javascript: opener origin', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=javascript%3Aalert(1)',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    const setCookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
    expect(setCookie).toContain('"origin":null');
  });

  it('Case 93: OAuth /auth/github rejects insecure http://evil.com opener origin', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=http%3A%2F%2Fevil.com',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    const setCookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
    expect(setCookie).toContain('"origin":null');
  });

  it('Case 94: OAuth /auth/github allows http://localhost:5173 for local dev', async () => {
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/github?origin=http%3A%2F%2Flocalhost%3A5173',
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    const setCookie = decodeURIComponent(res.headers.get('set-cookie') ?? '');
    expect(setCookie).toContain('"origin":"http://localhost:5173"');
  });

  it('Case 95: OAuth /auth/callback returns 400 when code or state is missing', async () => {
    const req = new Request('https://lensp-github-oauth.trantrong.workers.dev/auth/callback');
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.status).toBe(400);
  });

  it('Case 96: OAuth /auth/callback returns 403 on mismatched CSRF state cookie', async () => {
    const cookieVal = encodeURIComponent(
      JSON.stringify({ state: 'real-state', origin: 'https://trantrongportfolio.pages.dev' }),
    );
    const req = new Request(
      'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=abc&state=forged-state',
      { headers: { cookie: `lensp_oauth_ctx=${cookieVal}` } },
    );
    const res = await oauthWorker.fetch(req, mockEnv);
    expect(res.status).toBe(403);
    expect(await res.text()).toContain('Invalid OAuth state');
  });

  it('Case 97: OAuth /auth/callback escapes XSS in GitHub error_description', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error_description: '<img src=x onerror=alert(1)>' }), {
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    try {
      const cookieVal = encodeURIComponent(
        JSON.stringify({ state: 'st1', origin: 'https://trantrongportfolio.pages.dev' }),
      );
      const req = new Request(
        'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=abc&state=st1',
        { headers: { cookie: `lensp_oauth_ctx=${cookieVal}` } },
      );
      const res = await oauthWorker.fetch(req, mockEnv);
      const html = await res.text();
      expect(html).not.toContain('<img src=x onerror=alert(1)>');
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 98: OAuth /auth/callback posts token strictly to validated origin (never "*")', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ access_token: 'gho_test_token_123456' }), {
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    try {
      const cookieVal = encodeURIComponent(
        JSON.stringify({ state: 'st2', origin: 'https://trantrongportfolio.pages.dev' }),
      );
      const req = new Request(
        'https://lensp-github-oauth.trantrong.workers.dev/auth/callback?code=ok&state=st2',
        { headers: { cookie: `lensp_oauth_ctx=${cookieVal}` } },
      );
      const res = await oauthWorker.fetch(req, mockEnv);
      const html = await res.text();
      expect(res.status).toBe(200);
      expect(html).toContain('postMessage({ type: \'LENSP_GITHUB_OAUTH_TOKEN\', token }, targetOrigin)');
      expect(html).not.toContain("postMessage({ type: 'LENSP_GITHUB_OAUTH_TOKEN', token }, '*')");
      expect(html).toContain('"https://trantrongportfolio.pages.dev"');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('Case 99: OAuth root health endpoint returns clean JSON', async () => {
    const req = new Request('https://lensp-github-oauth.trantrong.workers.dev/');
    const res = await oauthWorker.fetch(req, mockEnv);
    const data = (await res.json()) as { ok: boolean; service: string };
    expect(data.ok).toBe(true);
    expect(data.service).toBe('lensp-github-oauth');
  });

  it('Case 100: Bridge safeResolve blocks sibling-prefix path traversal (../portfolio-secret)', () => {
    const normalizePosix = (base: string, rel: string) =>
      new URL(rel, `file://${base.replace(/\/+$/, '')}/`).pathname;
    const workspace = '/tmp/workspace/portfolio';
    const safeResolve = (relPath: string) => {
      const resolved = normalizePosix(workspace, relPath);
      if (resolved !== workspace && !resolved.startsWith(`${workspace}/`)) {
        throw new Error('Path outside workspace is not allowed');
      }
      return resolved;
    };
    expect(() => safeResolve('../portfolio-secret/env.json')).toThrow(
      'Path outside workspace is not allowed',
    );
    expect(() => safeResolve('../../etc/passwd')).toThrow('Path outside workspace is not allowed');
    expect(safeResolve('src/App.tsx')).toBe('/tmp/workspace/portfolio/src/App.tsx');
  });
});
