import { describe, expect, it } from 'vitest';
import {
  LENSP_BRAND_STYLE_ID,
  applyBrandKitLiveToDocument,
  createBrandKitFromTemplate,
  exportBrandKitToCss,
  parseBrandKitFile,
  patchBrandKitIntoCssSource,
  resetBrandKitLiveFromDocument,
} from '../src/utils/brand-kit';

describe('Brand Kit (Design System Library)', () => {
  it('parses .css (:root / @theme), .json (Figma/W3C), and .md (DESIGN.md) cleanly', () => {
    const cssKit = parseBrandKitFile(
      'localhost:5173',
      'tokens.css',
      ':root { --ds-primary: #3b82f6; --ds-bg: #09090b; --ds-radius-md: 12px; }',
    );
    expect(cssKit.colors.some((c) => c.value === '#3B82F6')).toBe(true);
    expect(cssKit.colors.some((c) => c.label.toLowerCase().includes('radius'))).toBe(false);
    expect(cssKit.radii.some((r) => r.value === '12px')).toBe(true);

    const jsonKit = parseBrandKitFile(
      'localhost:5173',
      'figma-vars.json',
      JSON.stringify({
        color: {
          primary: { $value: '#8b5cf6', $type: 'color' },
          surface: { $value: '#18181b', $type: 'color' },
        },
        radius: {
          card: { $value: '16px', $type: 'dimension' },
        },
      }),
    );
    expect(jsonKit.colors.some((c) => c.value === '#8B5CF6')).toBe(true);
    expect(jsonKit.radii.some((r) => r.value === '16px')).toBe(true);

    const mdKit = parseBrandKitFile(
      'localhost:5173',
      'DESIGN.md',
      '- Màu chính: #10B981\n- Bo góc thẻ: 16px\n- Tiêu đề lớn: 48px',
    );
    expect(mdKit.colors.some((c) => c.value === '#10B981')).toBe(true);
    expect(mdKit.radii.some((r) => r.value === '16px')).toBe(true);
  });

  it('patches Brand Kit CSS variables idempotently into src/index.css without duplicating', () => {
    const kit = createBrandKitFromTemplate('localhost:5173', 'vibrant-studio');
    const initialCss = '@import "tailwindcss";\nbody { margin: 0; }\n';
    const once = patchBrandKitIntoCssSource(initialCss, kit);
    expect(once).toContain('LENSP_BRAND_KIT_START');
    expect(once).toContain('--ds-primary: #8B5CF6;');

    // Update primary and re-patch -> replaces existing block in-place
    kit.colors[0].value = '#EC4899';
    const twice = patchBrandKitIntoCssSource(once, kit);
    expect(twice.match(/LENSP_BRAND_KIT_START/g)?.length).toBe(1);
    expect(twice).toContain('--ds-primary: #EC4899;');
    expect(twice).not.toContain('#8B5CF6');
  });

  it('injects :root runtime style, applies live font/radius preview, and resets cleanly', () => {
    document.body.innerHTML = '<h1 id="hero-title" style="font-size: 48px;">LensP</h1>';
    const kit = createBrandKitFromTemplate('localhost:5173', 'dark-saas');
    kit.fontSizes[0].originalValue = '48px';
    kit.fontSizes[0].value = '64px';

    applyBrandKitLiveToDocument(kit, document);
    const styleEl = document.getElementById(LENSP_BRAND_STYLE_ID);
    expect(styleEl).not.toBeNull();
    expect(styleEl?.textContent).toContain('--ds-primary: #3B82F6');
    expect(document.getElementById('hero-title')?.style.getPropertyValue('font-size')).toBe(
      'var(--ds-text-h1)',
    );
    expect(exportBrandKitToCss(kit)).toContain(':root {');

    resetBrandKitLiveFromDocument(document);
    expect(document.getElementById(LENSP_BRAND_STYLE_ID)).toBeNull();
    expect(document.getElementById('hero-title')?.style.getPropertyValue('font-size')).toBe('');
  });
});
