export interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ObstacleBox extends RectBox {
  isPrimaryCta?: boolean;
}

export type CopilotCorner = 'top-right' | 'bottom-left' | 'top-left' | 'bottom-right';

export const PRIMARY_CTA_PATTERN =
  /\b(save|deploy|publish|apply|create\s+deployment|create|upload|install|activate|submit|update|continue|confirm)\b|xuất bản|lưu|tải lên|áp dụng/i;

const EDGE_PAD = 16;
const TOP_NAV_CLEARANCE = 72;
const OBSTACLE_MARGIN = 12;

export function clampCopilotPosition(
  x: number,
  y: number,
  cardW: number,
  cardH: number,
  vw: number,
  vh: number,
  edgePad = 12,
): { x: number; y: number } {
  const maxX = Math.max(edgePad, vw - cardW - edgePad);
  const maxY = Math.max(edgePad, vh - cardH - edgePad);
  return {
    x: Math.round(Math.min(Math.max(x, edgePad), maxX)),
    y: Math.round(Math.min(Math.max(y, edgePad), maxY)),
  };
}

function rectOverlapArea(a: RectBox, b: RectBox): number {
  const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return xOverlap * yOverlap;
}

function scorePosition(
  x: number,
  y: number,
  cardW: number,
  cardH: number,
  obstacles: ObstacleBox[],
): number {
  const cardRect: RectBox = {
    left: x,
    top: y,
    right: x + cardW,
    bottom: y + cardH,
  };
  let score = 0;
  for (const obs of obstacles) {
    const padded: RectBox = {
      left: obs.left - OBSTACLE_MARGIN,
      top: obs.top - OBSTACLE_MARGIN,
      right: obs.right + OBSTACLE_MARGIN,
      bottom: obs.bottom + OBSTACLE_MARGIN,
    };
    const area = rectOverlapArea(cardRect, padded);
    if (area > 0) {
      score += area * (obs.isPrimaryCta ? 12 : 1);
    }
  }
  return score;
}

export function computeBestCopilotPosition(
  cardW: number,
  cardH: number,
  vw: number,
  vh: number,
  obstacles: ObstacleBox[],
  currentCorner?: CopilotCorner,
): { corner: CopilotCorner; x: number; y: number; overlapScore: number } {
  const rawCandidates: Array<{ corner: CopilotCorner; x: number; y: number }> = [
    { corner: 'top-right', x: vw - cardW - EDGE_PAD, y: TOP_NAV_CLEARANCE },
    { corner: 'bottom-left', x: EDGE_PAD, y: vh - cardH - EDGE_PAD },
    { corner: 'top-left', x: EDGE_PAD, y: TOP_NAV_CLEARANCE },
    { corner: 'bottom-right', x: vw - cardW - EDGE_PAD, y: vh - cardH - EDGE_PAD },
  ];

  const evaluated = rawCandidates.map((c) => {
    const clamped = clampCopilotPosition(c.x, c.y, cardW, cardH, vw, vh, 12);
    return {
      corner: c.corner,
      x: clamped.x,
      y: clamped.y,
      overlapScore: scorePosition(clamped.x, clamped.y, cardW, cardH, obstacles),
    };
  });

  // Hysteresis: keep current corner if it is already completely clear of obstacles
  if (currentCorner) {
    const existing = evaluated.find((e) => e.corner === currentCorner);
    if (existing && existing.overlapScore === 0) {
      return existing;
    }
  }

  let best = evaluated[0];
  for (let i = 1; i < evaluated.length; i += 1) {
    if (evaluated[i].overlapScore < best.overlapScore) {
      best = evaluated[i];
    }
  }
  return best;
}

export function collectVisibleActionObstacles(doc: Document): ObstacleBox[] {
  const vw = doc.defaultView?.innerWidth ?? 1280;
  const vh = doc.defaultView?.innerHeight ?? 800;
  const nodes = doc.querySelectorAll<HTMLElement>(
    'button, input[type="submit"], input[type="button"], a[role="button"], [role="button"]',
  );
  const obstacles: ObstacleBox[] = [];

  for (const el of Array.from(nodes)) {
    if (el.closest('[data-lensp-panel], [data-lensp-root], #lensp-shadow-host')) continue;
    if ((el as HTMLButtonElement).disabled) continue;

    const rect = el.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 14) continue;
    if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= vw || rect.top >= vh) continue;

    const style = doc.defaultView?.getComputedStyle(el);
    if (
      style &&
      (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05)
    ) {
      continue;
    }

    const label = [
      el.textContent || '',
      el.getAttribute('aria-label') || '',
      (el as HTMLInputElement).value || '',
    ]
      .join(' ')
      .trim();

    const isSubmit =
      el.tagName === 'INPUT' && (el as HTMLInputElement).type.toLowerCase() === 'submit';
    const isPrimaryCta = isSubmit || PRIMARY_CTA_PATTERN.test(label);

    obstacles.push({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      isPrimaryCta,
    });
  }

  return obstacles;
}
