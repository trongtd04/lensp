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

  it('treats reverted/equivalent CSS values (e.g. textAlign start vs left) as no-op so Pending clears', () => {
    expect(isEquivalentCssValue('textAlign', 'start', 'left')).toBe(true);
    expect(isEquivalentCssValue('textAlign', 'start', 'center')).toBe(false);
    expect(isEquivalentCssValue('fontWeight', 'normal', '400')).toBe(true);
    expect(isEquivalentCssValue('color', 'rgb(29, 29, 31)', '#1D1D1F')).toBe(true);
    expect(isEquivalentCssValue('backgroundColor', 'rgba(0, 0, 0, 0)', 'transparent')).toBe(true);
    expect(isEquivalentCssValue('padding', '0px 0px 0px 0px', '0px')).toBe(true);
  });
});
