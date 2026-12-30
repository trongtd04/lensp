import type { DesignToken } from '../types/tokens';

export const DEFAULT_COLOR_TOKENS: DesignToken[] = [
  { name: 'surface-white', category: 'color', value: '#FFFFFF', source: 'default-scale' },
  { name: 'surface-50', category: 'color', value: '#F8FAFC', source: 'default-scale' },
  { name: 'surface-100', category: 'color', value: '#F1F5F9', source: 'default-scale' },
  { name: 'neutral-500', category: 'color', value: '#64748B', source: 'default-scale' },
  { name: 'neutral-800', category: 'color', value: '#1E293B', source: 'default-scale' },
  { name: 'neutral-950', category: 'color', value: '#020617', source: 'default-scale' },
  { name: 'primary-500', category: 'color', value: '#3B82F6', source: 'default-scale' },
  { name: 'primary-600', category: 'color', value: '#2563EB', source: 'default-scale' },
  { name: 'primary-700', category: 'color', value: '#1D4ED8', source: 'default-scale' },
  { name: 'emerald-600', category: 'color', value: '#059669', source: 'default-scale' },
  { name: 'amber-500', category: 'color', value: '#F59E0B', source: 'default-scale' },
  { name: 'rose-600', category: 'color', value: '#E11D48', source: 'default-scale' },
];

export const DEFAULT_SPACING_TOKENS: DesignToken[] = [
  { name: 'space-0', category: 'spacing', value: '0px', source: 'default-scale' },
  { name: 'space-1', category: 'spacing', value: '4px 8px', source: 'default-scale' },
  { name: 'space-2', category: 'spacing', value: '8px 12px', source: 'default-scale' },
  { name: 'space-3', category: 'spacing', value: '12px 16px', source: 'default-scale' },
  { name: 'space-4', category: 'spacing', value: '14px 22px', source: 'default-scale' },
  { name: 'space-5', category: 'spacing', value: '16px 24px', source: 'default-scale' },
  { name: 'space-6', category: 'spacing', value: '20px 32px', source: 'default-scale' },
  { name: 'space-8', category: 'spacing', value: '24px 40px', source: 'default-scale' },
];

export const DEFAULT_RADIUS_TOKENS: DesignToken[] = [
  { name: 'radius-none', category: 'radius', value: '0px', source: 'default-scale' },
  { name: 'radius-sm', category: 'radius', value: '4px', source: 'default-scale' },
  { name: 'radius-md', category: 'radius', value: '8px', source: 'default-scale' },
  { name: 'radius-lg', category: 'radius', value: '12px', source: 'default-scale' },
  { name: 'radius-xl', category: 'radius', value: '16px', source: 'default-scale' },
  { name: 'radius-2xl', category: 'radius', value: '24px', source: 'default-scale' },
  { name: 'radius-full', category: 'radius', value: '9999px', source: 'default-scale' },
];

export const DEFAULT_TYPOGRAPHY_TOKENS: DesignToken[] = [
  { name: 'text-xs', category: 'typography', value: '12px', source: 'default-scale' },
  { name: 'text-sm', category: 'typography', value: '14px', source: 'default-scale' },
  { name: 'text-base', category: 'typography', value: '16px', source: 'default-scale' },
  { name: 'text-lg', category: 'typography', value: '18px', source: 'default-scale' },
  { name: 'text-xl', category: 'typography', value: '20px', source: 'default-scale' },
  { name: 'text-2xl', category: 'typography', value: '24px', source: 'default-scale' },
  { name: 'text-3xl', category: 'typography', value: '30px', source: 'default-scale' },
  { name: 'text-4xl', category: 'typography', value: '36px', source: 'default-scale' },
];

export function rgbToHex(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (trimmed === 'transparent') return null;
  if (trimmed.startsWith('#')) {
    if (trimmed.length === 4) {
      const r = trimmed[1];
      const g = trimmed[2];
      const b = trimmed[3];
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    if (trimmed.length === 7) return trimmed.toUpperCase();
    return null;
  }

  const match = trimmed.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/);
  if (!match) return null;

  const alpha = match[4] !== undefined ? Number.parseFloat(match[4]) : 1;
  if (Number.isFinite(alpha) && alpha === 0) return null;

  const toHex = (n: string) =>
    Math.max(0, Math.min(255, Number.parseInt(n, 10)))
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`.toUpperCase();
}

export function extractFirstPx(value: string): number {
  const match = value.match(/(-?\d+(?:\.\d+)?)px/i);
  if (!match) return 0;
  return Number.parseFloat(match[1]);
}

export function stepTokenScale(
  currentCssValue: string,
  scale: DesignToken[],
  direction: -1 | 1,
): DesignToken {
  if (scale.length === 0) {
    return {
      name: 'custom',
      category: 'spacing',
      value: currentCssValue,
      source: 'default-scale',
    };
  }

  const currentPx = extractFirstPx(currentCssValue);
  let closestIdx = 0;
  let smallestDiff = Number.POSITIVE_INFINITY;

  scale.forEach((token, idx) => {
    const tokenPx = extractFirstPx(token.value);
    const diff = Math.abs(tokenPx - currentPx);
    if (diff < smallestDiff) {
      smallestDiff = diff;
      closestIdx = idx;
    }
  });

  const nextIdx = Math.max(0, Math.min(scale.length - 1, closestIdx + direction));
  return scale[nextIdx];
}

export function matchTokenLabel(cssValue: string, tokens: DesignToken[]): string {
  const hex = rgbToHex(cssValue);
  if (hex) {
    const found = tokens.find((t) => rgbToHex(t.value) === hex);
    return found ? `${found.name} (${hex})` : hex;
  }

  const normalized = cssValue.trim().toLowerCase();
  const exact = tokens.find((t) => t.value.trim().toLowerCase() === normalized);
  if (exact) {
    return `${exact.name} (${exact.value})`;
  }

  const px = extractFirstPx(cssValue);
  const byPx = tokens.find((t) => extractFirstPx(t.value) === px && t.value.includes('px'));
  if (byPx && normalized.endsWith('px') && !normalized.includes(' ')) {
    return `${byPx.name} (${byPx.value})`;
  }

  return cssValue;
}
