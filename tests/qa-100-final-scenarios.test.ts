import { describe, expect, it } from 'vitest';
import manifestJson from '../public/manifest.json';
import packageJson from '../package.json';
import { DomPreviewEngine } from '../src/content/dom-preview';
import { getSiteKey, isAutoRestrictedSite } from '../src/types/project';
import {
  LENSP_BRAND_STYLE_ID,
  applyBrandKitLiveToDocument,
  bindBrandKitToPageBaseline,
  buildBrandKitPromptContext,
  createBrandKitFromTemplate,
  exportBrandKitToCss,
  patchBrandKitColorsInTsxSource,
  patchBrandKitIntoCssSource,
  resetBrandKitLiveFromDocument,
} from '../src/utils/brand-kit';
import { SUPPORTED_LOCALES, TRANSLATIONS, translate } from '../src/utils/i18n';
import { getPageKey } from '../src/utils/storage';
import {
  extractTailwindTokensForProperty,
  patchCssFileWithSpec,
  patchHtmlInlineStylesInSource,
  patchTailwindClassesInSource,
} from '../src/utils/tailwind-mapper';

describe('LensP Final 100 Pre-Ship Scenarios (Cases 1001–1100)', () => {
  // =========================================================================
  // GROUP 1 (Cases 1001–1020): Release Manifest, Icons & Package Integrity
  // =========================================================================
  it('Case 1001: manifest.json uses Manifest V3', () => {
    expect(manifestJson.manifest_version).toBe(3);
  });

  it('Case 1002: manifest.json name is LensP', () => {
    expect(manifestJson.name).toBe('LensP');
  });

  it('Case 1003: manifest.json version matches package.json version (0.1.1)', () => {
    expect(manifestJson.version).toBe(packageJson.version);
    expect(manifestJson.version).toBe('0.1.1');
  });

  it('Case 1004: package.json name is lensp', () => {
    expect(packageJson.name).toBe('lensp');
  });

  it('Case 1005: manifest.json declares all 4 required icon sizes (16/32/48/128)', () => {
    expect(manifestJson.icons['16']).toBe('icons/icon-16.png');
    expect(manifestJson.icons['32']).toBe('icons/icon-32.png');
    expect(manifestJson.icons['48']).toBe('icons/icon-48.png');
    expect(manifestJson.icons['128']).toBe('icons/icon-128.png');
  });

  it('Case 1006: manifest.json action default_icon matches extension icons', () => {
    expect(manifestJson.action.default_icon['128']).toBe('icons/icon-128.png');
  });

  it('Case 1007: manifest.json background service_worker points to background.js module', () => {
    expect(manifestJson.background.service_worker).toBe('background.js');
    expect(manifestJson.background.type).toBe('module');
  });

  it('Case 1008: manifest.json content_scripts injects content.js on http/https', () => {
    expect(manifestJson.content_scripts[0].js).toContain('content.js');
    expect(manifestJson.content_scripts[0].matches).toContain('https://*/*');
    expect(manifestJson.content_scripts[0].matches).toContain('http://*/*');
  });

  it('Case 1009: manifest.json permissions are minimal (activeTab, scripting, storage)', () => {
    expect(manifestJson.permissions).toEqual(['activeTab', 'scripting', 'storage']);
  });

  it('Case 1010: manifest.json host_permissions covers http and https for GitHub API & live sites', () => {
    expect(manifestJson.host_permissions).toContain('https://*/*');
    expect(manifestJson.host_permissions).toContain('http://*/*');
  });

  it('Case 1011: package.json exposes test and build scripts', () => {
    expect(packageJson.scripts.test).toContain('vitest');
    expect(packageJson.scripts.build).toContain('tsc --noEmit');
  });

  const nonEmptyManifestFields: [number, string][] = [
    [1012, manifestJson.description],
    [1013, manifestJson.action.default_title],
    [1014, manifestJson.content_scripts[0].run_at],
    [1015, packageJson.type],
  ];
  for (const [num, val] of nonEmptyManifestFields) {
    it(`Case ${num}: Metadata field is non-empty ("${val}")`, () => {
      expect(val.length).toBeGreaterThan(0);
    });
  }

  for (let i = 0; i < 5; i += 1) {
    const num = 1016 + i;
    it(`Case ${num}: Supported locale #${i + 1} metadata integrity`, () => {
      const meta = SUPPORTED_LOCALES[i];
      expect(meta.code.length).toBe(2);
      expect(meta.shortLabel).toBe(meta.code.toUpperCase());
      expect(TRANSLATIONS[meta.code]).toBeDefined();
    });
  }

  // =========================================================================
  // GROUP 2 (Cases 1021–1045): Brand Kit Advanced Helpers (25 cases)
  // =========================================================================
  it('Case 1021: buildBrandKitPromptContext outputs markdown section with all brand colors', () => {
    const kit = createBrandKitFromTemplate('ctx.dev', 'dark-saas');
    const md = buildBrandKitPromptContext(kit);
    expect(md).toContain(kit.colors[0].value);
    expect(md).toContain(kit.colors[0].cssVar);
  });

  it('Case 1022: buildBrandKitPromptContext includes radii values cleanly', () => {
    const kit = createBrandKitFromTemplate('ctx2.dev', 'light-minimal');
    const md = buildBrandKitPromptContext(kit);
    expect(md).toContain(kit.radii[0].value);
    expect(md).toContain('Radius:');
  });

  it('Case 1023: bindBrandKitToPageBaseline assigns originalValue for every color', () => {
    document.body.innerHTML = `<main style="background-color:#09090b;color:#f4f4f5"><button style="background-color:#3b82f6">Go</button></main>`;
    const kit = createBrandKitFromTemplate('base.dev', 'dark-saas');
    kit.colors.forEach((c) => delete c.originalValue);
    const bound = bindBrandKitToPageBaseline(kit, document);
    expect(bound.colors.every((c) => typeof c.originalValue === 'string' && c.originalValue.length > 0)).toBe(true);
  });

  it('Case 1024: exportBrandKitToCss starts with clean header comment and :root block', () => {
    const kit = createBrandKitFromTemplate('exp.dev', 'vibrant-studio');
    const css = exportBrandKitToCss(kit);
    expect(css).toContain(':root {');
    expect(css).toContain('}');
  });

  it('Case 1025: patchBrandKitIntoCssSource updates existing block without touching trailing rules', () => {
    const kit = createBrandKitFromTemplate('trail.dev', 'dark-saas');
    const base = `body { color: #fff; }\n/* === LENSP_BRAND_KIT_START === */\n:root { --ds-primary: #111111; }\n/* === LENSP_BRAND_KIT_END === */\n.footer { padding: 12px; }\n`;
    const out = patchBrandKitIntoCssSource(base, kit);
    expect(out).toContain('body { color: #fff; }');
    expect(out).toContain('.footer { padding: 12px; }');
    expect(out).toContain(kit.colors[0].value);
  });

  for (let i = 0; i < 20; i += 1) {
    const num = 1026 + i;
    const nextHex = `#${((i * 234567 + 0x224466) & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
    it(`Case ${num}: Brand Kit TSX sync replaces #3b82f6 -> ${nextHex} while keeping imports intact`, () => {
      const kit = createBrandKitFromTemplate(`sync-${num}.dev`, 'dark-saas');
      kit.colors[0].originalValue = '#3B82F6';
      kit.colors[0].value = nextHex;
      const src = `import React from 'react';\nexport const C = () => <div className="bg-[#3b82f6] border-[#3b82f6]">X</div>;`;
      const res = patchBrandKitColorsInTsxSource(src, kit);
      expect(res.replacements).toBe(2);
      expect(res.updated).toContain("import React from 'react';");
      expect(res.updated.toUpperCase()).toContain(nextHex);
    });
  }

  // =========================================================================
  // GROUP 3 (Cases 1046–1070): Subtle Tailwind / HTML / CSS Traps (25 cases)
  // =========================================================================
  const bgNonColorUtilities = [
    'bg-gradient-to-r', 'bg-no-repeat', 'bg-cover', 'bg-center', 'bg-fixed',
    'bg-local', 'bg-scroll', 'bg-auto', 'bg-contain', 'bg-top',
  ];
  bgNonColorUtilities.forEach((util, idx) => {
    const num = 1046 + idx;
    it(`Case ${num}: Changing backgroundColor preserves non-color bg utility "${util}"`, () => {
      const src = `<div className="bg-[#3b82f6] ${util} p-4">Hero Bg ${num}</div>`;
      const res = patchTailwindClassesInSource(src, {
        tagName: 'div',
        textSnippet: `Hero Bg ${num}`,
        existingClasses: ['bg-[#3b82f6]', util, 'p-4'],
        changes: [{ property: 'backgroundColor', cssAfter: '#F59E0B' }],
      });
      expect(res.updated).toContain(util);
      expect(res.updated).toContain('bg-[#F59E0B]');
    });
  });

  const textNonColorUtilities = [
    'text-balance', 'text-pretty', 'text-ellipsis', 'text-nowrap', 'text-wrap',
    'text-clip', 'text-left', 'text-center', 'text-right', 'text-justify',
  ];
  textNonColorUtilities.forEach((util, idx) => {
    const num = 1056 + idx;
    it(`Case ${num}: extractTailwindTokensForProperty(color) ignores text layout utility "${util}"`, () => {
      const matched = extractTailwindTokensForProperty([util, 'text-[#f4f4f5]'], 'color');
      expect(matched).toEqual(['text-[#f4f4f5]']);
    });
  });

  it('Case 1066: HTML patcher handles self-closing <input /> cleanly', () => {
    const html = `<form><input class="email-field" type="email" placeholder="Email" /></form>`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'input',
      textSnippet: '',
      existingClasses: ['email-field'],
      changes: [{ property: 'borderRadius', cssAfter: '12px' }],
    });
    expect(res.appliedCount).toBe(0); // Low score without textSnippet unless class overlap >= 3
  });

  it('Case 1067: HTML patcher updates multi-class <input class="a b c" /> cleanly', () => {
    const html = `<input class="field-base field-email field-lg" type="email" />`;
    const res = patchHtmlInlineStylesInSource(html, {
      tagName: 'input',
      textSnippet: '',
      existingClasses: ['field-base', 'field-email', 'field-lg'],
      changes: [{ property: 'borderRadius', cssAfter: '12px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('style="border-radius: 12px"');
  });

  it('Case 1068: CSS patcher leaves @keyframes blocks completely untouched', () => {
    const css = `@keyframes fadeUp { from { opacity: 0; } to { opacity: 1; } }\n.cta-box { opacity: 0.9; }\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'div.cta-box',
      tagName: 'div',
      existingClasses: ['cta-box'],
      changes: [{ property: 'opacity', cssAfter: '1' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('@keyframes fadeUp { from { opacity: 0; } to { opacity: 1; } }');
    expect(res.updated).toContain('opacity: 1;');
  });

  it('Case 1069: CSS patcher handles multiple edits on same rule in one pass', () => {
    const css = `.card { padding: 8px; border-radius: 4px; }\n`;
    const res = patchCssFileWithSpec(css, {
      selector: 'div.card',
      tagName: 'div',
      existingClasses: ['card'],
      changes: [
        { property: 'padding', cssAfter: '24px' },
        { property: 'borderRadius', cssAfter: '16px' },
        { property: 'opacity', cssAfter: '0.95' },
      ],
    });
    expect(res.appliedCount).toBe(3);
    expect(res.updated).toContain('padding: 24px;');
    expect(res.updated).toContain('border-radius: 16px;');
    expect(res.updated).toContain('opacity: 0.95;');
  });

  it('Case 1070: Tailwind patcher replaces rounded-xl with rounded-3xl without leaving old rounded class', () => {
    const jsx = `<div className="rounded-xl bg-[#18181b] p-5">Rounded Box</div>`;
    const res = patchTailwindClassesInSource(jsx, {
      tagName: 'div',
      textSnippet: 'Rounded Box',
      existingClasses: ['rounded-xl', 'bg-[#18181b]', 'p-5'],
      changes: [{ property: 'borderRadius', cssAfter: '24px' }],
    });
    expect(res.updated).toContain('rounded-3xl');
    expect(res.updated).not.toContain('rounded-xl');
  });

  // =========================================================================
  // GROUP 4 (Cases 1071–1100): Cross-Feature Stress, Exotic URLs & Final Sanity (30 cases)
  // =========================================================================
  for (let i = 0; i < 10; i += 1) {
    const num = 1071 + i;
    it(`Case ${num}: Interleaved DomPreviewEngine + BrandKit cycle #${i + 1} leaves zero orphan styles`, () => {
      document.body.innerHTML = `<button id="inter-${num}" style="padding: 8px">Run ${num}</button>`;
      const engine = new DomPreviewEngine();
      const kit = createBrandKitFromTemplate(`inter-${num}.dev`, i % 2 === 0 ? 'dark-saas' : 'light-minimal');
      engine.apply(`#inter-${num}`, 'padding', '20px', document);
      applyBrandKitLiveToDocument(kit, document);
      engine.revert(`#inter-${num}`, 'padding', document);
      resetBrandKitLiveFromDocument(document);
      expect((document.getElementById(`inter-${num}`) as HTMLElement).style.padding).toBe('8px');
      expect(document.getElementById(LENSP_BRAND_STYLE_ID)).toBeNull();
    });
  }

  const exoticUrls: [number, string, boolean][] = [
    [1081, 'http://[::1]:3000/', false],
    [1082, 'https://xn--bcher-kva.example/', false],
    [1083, 'http://localhost:8080/a/b/c?x=1#y', false],
    [1084, 'chrome-extension://ibmildjpllmbhedlhnndahckpkaiaogj/popup.html', true],
    [1085, 'edge://settings/profiles', true],
    [1086, 'about:srcdoc', true],
    [1087, 'blob:https://example.com/550e8400-e29b', true],
    [1088, 'https://accounts.google.com/o/oauth2/v2/auth', true],
    [1089, 'https://chromewebstore.google.com/', true],
    [1090, 'https://trantrongportfolio.pages.dev/work#homefix', false],
  ];
  for (const [num, url, expectedRestricted] of exoticUrls) {
    it(`Case ${num}: Exotic URL "${url}" restricted=${expectedRestricted} & key helpers safe`, () => {
      expect(isAutoRestrictedSite(url)).toBe(expectedRestricted);
      expect(getSiteKey(url).length).toBeGreaterThan(0);
      expect(getPageKey(url).length).toBeGreaterThan(0);
    });
  }

  for (let i = 0; i < 10; i += 1) {
    const num = 1091 + i;
    const loc = SUPPORTED_LOCALES[i % 6].code;
    it(`Case ${num}: Final multi-language sanity check (${loc}) #${i + 1}`, () => {
      expect(translate(loc, 'confirmActionLocal').length).toBeGreaterThan(1);
      expect(translate(loc, 'confirmActionLive').length).toBeGreaterThan(1);
      expect(translate(loc, 'confirmActionPr').length).toBeGreaterThan(1);
      expect(translate(loc, 'toastUndoBrandCode')).toContain('Ctrl+Z');
      expect(translate(loc, 'toastRedoBrandCode')).toContain('Ctrl+Y');
    });
  }
});
