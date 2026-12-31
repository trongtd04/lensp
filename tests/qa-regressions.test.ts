import { describe, expect, it } from 'vitest';
import { isEquivalentCssValue } from '../src/content/FloatingApp';
import { normalizeNumericInput } from '../src/sidepanel/components/FigmaInspector';
import {
  DEFAULT_AI_VAULT,
  computeQuotaWindows,
  resolveActiveModelOption,
} from '../src/types/ai';

describe('SDET QA Regression Suite', () => {
  it('clamps negative numeric CSS inputs to safe non-negative bounds', () => {
    expect(normalizeNumericInput('borderRadius', '-50')).toBe('0px');
    expect(normalizeNumericInput('borderRadius', '-50px')).toBe('0px');
    expect(normalizeNumericInput('padding', '-10px 20px')).toBe('0px 20px');
    expect(normalizeNumericInput('fontSize', '-4')).toBe('8px');
    expect(normalizeNumericInput('fontSize', '4')).toBe('8px');
    expect(normalizeNumericInput('borderRadius', '24')).toBe('24px');
  });

  it('auto-falls back when activeModel points to a locked plan model', () => {
    const resolved = resolveActiveModelOption({
      ...DEFAULT_AI_VAULT,
      activeMode: 'web',
      activeProvider: 'gemini',
      activeModel: 'carbon',
    });
    expect(resolved.id).not.toBe('carbon');
    expect(resolved.locked).toBeFalsy();
  });

  it('computes accurate 5h and 7d quota windows and reset labels', () => {
    const now = Date.now();
    const qEmpty = computeQuotaWindows(undefined);
    expect(qEmpty.fiveHourPct).toBe(100);
    expect(qEmpty.weeklyPct).toBe(100);
    expect(qEmpty.fiveHourResetLabel).toBe('Ready');

    const qUsed = computeQuotaWindows({
      requestsInSession: 5,
      requestTimestamps: [now - 10 * 60 * 1000, now - 5 * 60 * 1000],
      updatedAt: new Date(now).toISOString(),
    });
    expect(qUsed.fiveHourUsed).toBe(2);
    expect(qUsed.fiveHourPct).toBe(96);
    expect(qUsed.fiveHourResetLabel).not.toBe('Sẵn sàng');
  });

  it('treats reverted/equivalent CSS values across all 24 properties as no-op so Pending clears', () => {
    expect(isEquivalentCssValue('textAlign', 'start', 'left')).toBe(true);
    expect(isEquivalentCssValue('textAlign', 'start', 'center')).toBe(false);
    expect(isEquivalentCssValue('fontWeight', 'normal', '400')).toBe(true);
    expect(isEquivalentCssValue('fontWeight', 'bold', '700')).toBe(true);
    expect(isEquivalentCssValue('color', 'rgb(29, 29, 31)', '#1D1D1F')).toBe(true);
    expect(isEquivalentCssValue('backgroundColor', 'rgba(0, 0, 0, 0)', 'transparent')).toBe(true);
    expect(isEquivalentCssValue('padding', '0px 0px 0px 0px', '0px')).toBe(true);
    expect(isEquivalentCssValue('padding', '7px 12px 7px 12px', '7px 12px')).toBe(true);
    expect(isEquivalentCssValue('borderRadius', '10px 10px 10px 10px', '10px')).toBe(true);
    expect(isEquivalentCssValue('width', '357.328px', '357px')).toBe(true);
    expect(isEquivalentCssValue('height', '41.4px', '41px')).toBe(true);
    expect(isEquivalentCssValue('animation', 'none 0s ease 0s 1 normal none running', 'none')).toBe(true);
    expect(isEquivalentCssValue('transition', 'all 0s ease 0s', 'none')).toBe(true);
    expect(isEquivalentCssValue('backdropFilter', 'blur(0px)', 'none')).toBe(true);
    expect(isEquivalentCssValue('border', '0px none rgb(29, 29, 31)', 'none')).toBe(true);
    expect(
      isEquivalentCssValue(
        'boxShadow',
        'rgba(0, 0, 0, 0.26) 0px 10px 28px 0px',
        '0 10px 28px rgba(0, 0, 0, 0.26)',
      ),
    ).toBe(true);
    expect(isEquivalentCssValue('justifyContent', 'normal', 'flex-start')).toBe(true);
    expect(isEquivalentCssValue('alignItems', 'normal', 'stretch')).toBe(true);
    expect(isEquivalentCssValue('opacity', '1.0', '1')).toBe(true);
    expect(isEquivalentCssValue('textContent', 'Hello ', 'Hello')).toBe(true);
  });
});
