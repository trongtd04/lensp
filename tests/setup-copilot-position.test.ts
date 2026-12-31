import { describe, expect, it } from 'vitest';
import {
  PRIMARY_CTA_PATTERN,
  clampCopilotPosition,
  computeBestCopilotPosition,
  type ObstacleBox,
} from '../src/content/setup-copilot-position';

describe('Setup Co-Pilot smart positioning & anti-overlap', () => {
  const VW = 1536;
  const VH = 864;
  const CARD_W = 332;
  const CARD_H = 292;

  it('defaults to top-right below header nav when screen is unobstructed', () => {
    const pos = computeBestCopilotPosition(CARD_W, CARD_H, VW, VH, []);
    expect(pos.corner).toBe('top-right');
    expect(pos.y).toBe(72);
    expect(pos.x).toBe(VW - CARD_W - 16);
    expect(pos.overlapScore).toBe(0);
  });

  it('dodges Cloudflare Pages bottom-right Save and Deploy CTA cleanly', () => {
    const saveAndDeploy: ObstacleBox = {
      left: 1320,
      top: 720,
      right: 1490,
      bottom: 760,
      isPrimaryCta: true,
    };
    const pos = computeBestCopilotPosition(CARD_W, CARD_H, VW, VH, [saveAndDeploy], 'bottom-right');
    expect(pos.corner).toBe('top-right');
    expect(pos.overlapScore).toBe(0);
  });

  it('dodges top-right Publish CTA (Framer/Shopify/Webflow) to bottom-left', () => {
    const publishBtn: ObstacleBox = {
      left: 1390,
      top: 84,
      right: 1500,
      bottom: 120,
      isPrimaryCta: true,
    };
    const pos = computeBestCopilotPosition(CARD_W, CARD_H, VW, VH, [publishBtn], 'top-right');
    expect(pos.corner).toBe('bottom-left');
    expect(pos.overlapScore).toBe(0);
  });

  it('picks top-left when both top-right and bottom-left have primary actions', () => {
    const obstacles: ObstacleBox[] = [
      { left: 1380, top: 80, right: 1500, bottom: 120, isPrimaryCta: true },
      { left: 30, top: 760, right: 180, bottom: 800, isPrimaryCta: true },
    ];
    const pos = computeBestCopilotPosition(CARD_W, CARD_H, VW, VH, obstacles);
    expect(pos.corner).toBe('top-left');
    expect(pos.overlapScore).toBe(0);
  });

  it('keeps current corner when already unobstructed (hysteresis prevents jitter)', () => {
    const saveAndDeploy: ObstacleBox = {
      left: 1320,
      top: 720,
      right: 1490,
      bottom: 760,
      isPrimaryCta: true,
    };
    const pos = computeBestCopilotPosition(CARD_W, CARD_H, VW, VH, [saveAndDeploy], 'bottom-left');
    expect(pos.corner).toBe('bottom-left');
    expect(pos.overlapScore).toBe(0);
  });

  it('clamps dragged coordinates strictly inside viewport bounds', () => {
    expect(clampCopilotPosition(-120, -50, CARD_W, CARD_H, VW, VH)).toEqual({ x: 12, y: 12 });
    expect(clampCopilotPosition(9999, 9999, CARD_W, CARD_H, VW, VH)).toEqual({
      x: VW - CARD_W - 12,
      y: VH - CARD_H - 12,
    });
  });

  it('recognizes common dashboard Save/Deploy/Publish CTAs', () => {
    expect(PRIMARY_CTA_PATTERN.test('Save and Deploy')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Publish')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Save Changes')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Apply')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Install Now')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Xuất bản')).toBe(true);
    expect(PRIMARY_CTA_PATTERN.test('Privacy Policy')).toBe(false);
  });
});
