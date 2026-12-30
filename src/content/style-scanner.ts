import type { DesignToken, DesignTokenSet } from '../types/tokens';
import {
  DEFAULT_COLOR_TOKENS,
  DEFAULT_RADIUS_TOKENS,
  DEFAULT_SPACING_TOKENS,
  DEFAULT_TYPOGRAPHY_TOKENS,
  extractFirstPx,
  rgbToHex,
} from '../utils/default-tokens';

const MAX_SCAN_ELEMENTS = 220;

interface CssVarTokens {
  colors: DesignToken[];
  radius: DesignToken[];
  typography: DesignToken[];
}

function scanRootCssVariables(doc: Document): CssVarTokens {
  const colors: DesignToken[] = [];
  const radius: DesignToken[] = [];
  const typography: DesignToken[] = [];
  const seenVarNames = new Set<string>();

  const rootStyle = doc.defaultView?.getComputedStyle(doc.documentElement);
  if (!rootStyle) return { colors, radius, typography };

  const sheets = Array.from(doc.styleSheets ?? []);
  for (const sheet of sheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      // Cross-origin stylesheet — skip safely
      continue;
    }

    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSStyleRule)) continue;
      if (!rule.selectorText.includes(':root') && !rule.selectorText.includes(':host')) continue;

      for (let i = 0; i < rule.style.length; i += 1) {
        const propName = rule.style[i];
        if (!propName.startsWith('--') || propName.startsWith('--tw-')) continue;
        if (seenVarNames.has(propName)) continue;
        seenVarNames.add(propName);

        const resolved = rootStyle.getPropertyValue(propName).trim();
        if (!resolved) continue;

        const cleanName = propName.replace(/^--/, '');
        const hex = rgbToHex(resolved);
        if (hex && colors.length < 10) {
          colors.push({
            name: cleanName,
            category: 'color',
            value: hex,
            source: 'auto-detected',
            cssVariable: propName,
          });
          continue;
        }

        if (/radius/i.test(cleanName) && /px|rem/i.test(resolved) && radius.length < 6) {
          radius.push({
            name: cleanName,
            category: 'radius',
            value: resolved,
            source: 'auto-detected',
            cssVariable: propName,
          });
          continue;
        }

        if (/text|font-size/i.test(cleanName) && /px|rem/i.test(resolved) && typography.length < 6) {
          typography.push({
            name: cleanName,
            category: 'typography',
            value: resolved,
            source: 'auto-detected',
            cssVariable: propName,
          });
        }
      }
    }
  }

  return { colors, radius, typography };
}

export function scanPageDesignTokens(doc: Document = document): DesignTokenSet {
  const cssVars = scanRootCssVariables(doc);

  const colorCounts = new Map<string, number>();
  const fontSizeCounts = new Map<string, number>();
  const radiusCounts = new Map<string, number>();

  const elements = Array.from(doc.querySelectorAll('body *')).filter(
    (el) =>
      !el.closest('[data-lensp-ui="true"], [data-vucc-host="true"], #lensp-floating-ui-root'),
  );

  const step = Math.max(1, Math.floor(elements.length / MAX_SCAN_ELEMENTS));
  for (let i = 0; i < elements.length; i += step) {
    const el = elements[i];
    const style = doc.defaultView?.getComputedStyle(el);
    if (!style || style.display === 'none' || style.visibility === 'hidden') continue;

    for (const rawColor of [style.color, style.backgroundColor, style.borderColor]) {
      const hex = rgbToHex(rawColor);
      if (hex) {
        colorCounts.set(hex, (colorCounts.get(hex) ?? 0) + 1);
      }
    }

    const fontPx = Math.round(extractFirstPx(style.fontSize));
    if (fontPx >= 10 && fontPx <= 72) {
      const key = `${fontPx}px`;
      fontSizeCounts.set(key, (fontSizeCounts.get(key) ?? 0) + 1);
    }

    const radiusPx = Math.round(extractFirstPx(style.borderRadius));
    if (radiusPx > 0 && radiusPx <= 64) {
      const key = `${radiusPx}px`;
      radiusCounts.set(key, (radiusCounts.get(key) ?? 0) + 1);
    }
  }

  const seenColorHex = new Set(cssVars.colors.map((t) => t.value.toUpperCase()));
  const detectedColors: DesignToken[] = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .filter(([hex]) => !seenColorHex.has(hex.toUpperCase()))
    .slice(0, 8)
    .map(([hex], idx) => ({
      name: `page-color-${idx + 1}`,
      category: 'color',
      value: hex,
      source: 'auto-detected',
    }));

  detectedColors.forEach((t) => seenColorHex.add(t.value.toUpperCase()));
  const mergedColors = [
    ...cssVars.colors,
    ...detectedColors,
    ...DEFAULT_COLOR_TOKENS.filter((t) => !seenColorHex.has(t.value.toUpperCase())),
  ];

  const seenFonts = new Set(cssVars.typography.map((t) => t.value));
  const detectedFonts: DesignToken[] = Array.from(fontSizeCounts.entries())
    .sort((a, b) => extractFirstPx(a[0]) - extractFirstPx(b[0]))
    .filter(([size]) => !seenFonts.has(size))
    .slice(0, 8)
    .map(([size]) => ({
      name: `page-${size}`,
      category: 'typography',
      value: size,
      source: 'auto-detected',
    }));

  detectedFonts.forEach((t) => seenFonts.add(t.value));
  const mergedTypography = [
    ...cssVars.typography,
    ...detectedFonts,
    ...DEFAULT_TYPOGRAPHY_TOKENS.filter((t) => !seenFonts.has(t.value)),
  ].sort((a, b) => extractFirstPx(a.value) - extractFirstPx(b.value));

  const seenRadii = new Set(cssVars.radius.map((t) => t.value));
  const detectedRadii: DesignToken[] = Array.from(radiusCounts.entries())
    .sort((a, b) => extractFirstPx(a[0]) - extractFirstPx(b[0]))
    .filter(([r]) => !seenRadii.has(r))
    .slice(0, 5)
    .map(([radius]) => ({
      name: `page-r-${radius}`,
      category: 'radius',
      value: radius,
      source: 'auto-detected',
    }));

  detectedRadii.forEach((t) => seenRadii.add(t.value));
  const mergedRadius = [
    ...cssVars.radius,
    ...detectedRadii,
    ...DEFAULT_RADIUS_TOKENS.filter((t) => !seenRadii.has(t.value)),
  ].sort((a, b) => extractFirstPx(a.value) - extractFirstPx(b.value));

  return {
    pageOrigin: doc.location?.origin || 'local',
    colors: mergedColors,
    spacing: DEFAULT_SPACING_TOKENS,
    radius: mergedRadius,
    typography: mergedTypography,
    scannedAt: new Date().toISOString(),
  };
}
