import { describe, expect, it } from 'vitest';
import { DomPreviewEngine } from '../src/content/dom-preview';
import {
  LENSP_EFFECTS_STYLE_ID,
  MOTION_PRESETS,
  detectMotionPresetFromCss,
  getQuickEffectSuggestions,
} from '../src/utils/effects-presets';
import { suggestTailwindClass } from '../src/utils/tailwind-mapper';

describe('Effects, Hover & Motion Presets Engine', () => {
  it('applies and cleanly reverts hoverEffect via data-lensp-hover and injects runtime CSS once', () => {
    document.body.innerHTML = '<button id="cta">Bắt đầu</button>';
    const engine = new DomPreviewEngine();

    const applied = engine.apply('#cta', 'hoverEffect', 'lift', document);
    expect(applied?.cssBefore).toBe('none');
    expect(applied?.cssAfter).toBe('lift');

    const btn = document.getElementById('cta')!;
    expect(btn.getAttribute('data-lensp-hover')).toBe('lift');
    expect(document.getElementById(LENSP_EFFECTS_STYLE_ID)).not.toBeNull();

    // Revert restores clean state
    const reverted = engine.revert('#cta', 'hoverEffect', document);
    expect(reverted).toBe(true);
    expect(btn.getAttribute('data-lensp-hover')).toBeNull();
  });

  it('applies animation preset, detects preset ID, and supports replayAnimation', () => {
    document.body.innerHTML = '<div id="card">Hero Card</div>';
    const engine = new DomPreviewEngine();
    const fadeUp = MOTION_PRESETS.find((p) => p.id === 'fade-up')!;
    const cssAnim = fadeUp.buildCssAnimation(300, 'spring');

    const res = engine.apply('#card', 'animation', cssAnim, document);
    expect(res?.cssAfter).toContain('lensp-fade-up');
    expect(detectMotionPresetFromCss(res?.cssAfter ?? '')).toBe('fade-up');
    expect(engine.replayAnimation('#card', document)).toBe(true);

    engine.revert('#card', 'animation', document);
    expect(document.getElementById('card')!.style.getPropertyValue('animation')).toBe('');
  });

  it('maps opacity, backdropFilter, border, shadow glow, and hoverEffect to Tailwind classes', () => {
    expect(suggestTailwindClass('opacity', '0.75')).toBe('opacity-75');
    expect(suggestTailwindClass('backdropFilter', 'blur(12px)')).toBe('backdrop-blur-md');
    expect(suggestTailwindClass('border', '1px solid rgba(255, 255, 255, 0.14)')).toBe(
      'border border-[rgba(255,255,255,0.14)]',
    );
    expect(suggestTailwindClass('boxShadow', '0 10px 28px rgba(0, 0, 0, 0.26)')).toBe('shadow-lg');
    expect(suggestTailwindClass('hoverEffect', 'lift')).toContain('hover:-translate-y-1');
    expect(suggestTailwindClass('hoverEffect', 'scale')).toContain('hover:scale-[1.03]');
  });

  it('returns contextual Vietnamese Canva-style suggestions and cleanly clears temporary hover preview', () => {
    const btnSugs = getQuickEffectSuggestions('button');
    expect(btnSugs.some((s) => s.label === 'Nổi nhẹ khi rê')).toBe(true);
    const textSugs = getQuickEffectSuggestions('h1');
    expect(textSugs.some((s) => s.label === 'Rõ dần từ mờ')).toBe(true);
    const cardSugs = getQuickEffectSuggestions('div');
    expect(cardSugs.some((s) => s.label === 'Kính mờ sang trọng')).toBe(true);

    document.body.innerHTML = '<div id="box">Card</div>';
    const engine = new DomPreviewEngine();
    engine.startTemporaryPreview('#box', { previewKind: 'glass' }, document);
    expect(document.getElementById('box')!.getAttribute('data-lensp-preview')).toBe('glass');
    engine.clearTemporaryPreview();
    expect(document.getElementById('box')!.getAttribute('data-lensp-preview')).toBeNull();
  });
});
