import { describe, expect, it } from 'vitest';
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
    expect(qEmpty.fiveHourResetLabel).toBe('Sẵn sàng');

    const qUsed = computeQuotaWindows({
      requestsInSession: 5,
      requestTimestamps: [now - 10 * 60 * 1000, now - 5 * 60 * 1000],
      updatedAt: new Date(now).toISOString(),
    });
    expect(qUsed.fiveHourUsed).toBe(2);
    expect(qUsed.fiveHourPct).toBe(96);
    expect(qUsed.fiveHourResetLabel).not.toBe('Sẵn sàng');
  });
});
