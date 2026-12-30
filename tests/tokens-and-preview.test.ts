import { describe, expect, it } from 'vitest';
import { DomPreviewEngine } from '../src/content/dom-preview';
import { scanPageDesignTokens } from '../src/content/style-scanner';
import {
  DEFAULT_COLOR_TOKENS,
  DEFAULT_TYPOGRAPHY_TOKENS,
  matchTokenLabel,
  rgbToHex,
  stepTokenScale,
} from '../src/utils/default-tokens';

describe('design token utilities', () => {
  it('converts rgb/rgba strings to uppercase hex and ignores transparent', () => {
    expect(rgbToHex('rgb(37, 99, 235)')).toBe('#2563EB');
    expect(rgbToHex('rgba(255, 255, 255, 1)')).toBe('#FFFFFF');
    expect(rgbToHex('rgba(0, 0, 0, 0)')).toBeNull();
    expect(rgbToHex('transparent')).toBeNull();
  });

  it('steps +1 and -1 along token scale and clamps at boundaries', () => {
    expect(stepTokenScale('14px', DEFAULT_TYPOGRAPHY_TOKENS, 1).value).toBe('16px');
    expect(stepTokenScale('14px', DEFAULT_TYPOGRAPHY_TOKENS, -1).value).toBe('12px');
    expect(stepTokenScale('12px', DEFAULT_TYPOGRAPHY_TOKENS, -1).value).toBe('12px');
    expect(stepTokenScale('36px', DEFAULT_TYPOGRAPHY_TOKENS, 1).value).toBe('36px');
  });

  it('matches known color token labels from rgb values', () => {
    expect(matchTokenLabel('rgb(37, 99, 235)', DEFAULT_COLOR_TOKENS)).toBe(
      'primary-600 (#2563EB)',
    );
  });
});

describe('DomPreviewEngine', () => {
  it('applies live preview, preserves original inline styles, and reverts cleanly', () => {
    document.body.innerHTML = `<button id="cta" style="font-size: 14px;">View my CV</button>`;
    const btn = document.getElementById('cta')!;
    const engine = new DomPreviewEngine();

    const first = engine.apply('#cta', 'fontSize', '16px', document);
    expect(first?.cssBefore).toBe('14px');
    expect(btn.style.getPropertyValue('font-size')).toBe('16px');

    // Second edit should still remember the original 14px baseline
    const second = engine.apply('#cta', 'fontSize', '20px', document);
    expect(second?.cssBefore).toBe('14px');
    expect(btn.style.getPropertyValue('font-size')).toBe('20px');

    engine.apply('#cta', 'borderRadius', '12px', document);
    expect(btn.style.getPropertyValue('border-radius')).toBe('12px');

    // Revert single property
    engine.revert('#cta', 'borderRadius', document);
    expect(btn.style.getPropertyValue('border-radius')).toBe('');
    expect(btn.style.getPropertyValue('font-size')).toBe('20px');

    // Reset all restores original inline font-size
    engine.resetAll();
    expect(btn.style.getPropertyValue('font-size')).toBe('14px');
  });
});

describe('scanPageDesignTokens', () => {
  it('extracts colors and font sizes from page while ignoring extension overlay host', () => {
    document.body.innerHTML = `
      <main>
        <h1 style="color: rgb(15, 23, 42); font-size: 28px;">Portfolio</h1>
        <button style="background-color: rgb(37, 99, 235); font-size: 15px;">View my CV</button>
      </main>
      <div data-vucc-host="true">
        <span style="color: rgb(255, 0, 255); font-size: 42px;">Overlay</span>
      </div>
    `;

    const result = scanPageDesignTokens(document);
    const detectedColorValues = result.colors
      .filter((c) => c.source === 'auto-detected')
      .map((c) => c.value);

    expect(detectedColorValues).toContain('#0F172A');
    expect(detectedColorValues).toContain('#2563EB');
    expect(detectedColorValues).not.toContain('#FF00FF');

    const fontValues = result.typography.map((t) => t.value);
    expect(fontValues).toContain('28px');
    expect(fontValues).toContain('15px');
    expect(fontValues).not.toContain('42px');
  });
});
