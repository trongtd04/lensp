import type { BrandColorItem, BrandKit, BrandScaleItem } from '../types/brand-kit';
import { rgbToHex } from './default-tokens';

export const LENSP_BRAND_STYLE_ID = 'lensp-brand-kit-runtime-vars';

export interface BrandKitTemplate {
  id: string;
  name: string;
  previewSwatches: [string, string, string];
  colors: BrandColorItem[];
  radii: BrandScaleItem[];
  fontSizes: BrandScaleItem[];
}

export const BRAND_KIT_TEMPLATES: BrandKitTemplate[] = [
  {
    id: 'dark-saas',
    name: 'Dark SaaS',
    previewSwatches: ['#09090B', '#3B82F6', '#F4F4F5'],
    colors: [
      { id: 'c_primary', label: 'Màu chính', cssVar: '--ds-primary', value: '#3B82F6' },
      { id: 'c_bg', label: 'Màu nền', cssVar: '--ds-bg', value: '#09090B' },
      { id: 'c_surface', label: 'Màu khung', cssVar: '--ds-surface', value: '#18181B' },
      { id: 'c_text', label: 'Màu chữ', cssVar: '--ds-text', value: '#F4F4F5' },
      { id: 'c_accent', label: 'Màu nhấn', cssVar: '--ds-accent', value: '#60A5FA' },
    ],
    radii: [
      { id: 'r_sm', label: 'Nhỏ', cssVar: '--ds-radius-sm', value: '6px' },
      { id: 'r_md', label: 'Vừa', cssVar: '--ds-radius-md', value: '12px' },
      { id: 'r_lg', label: 'Lớn', cssVar: '--ds-radius-lg', value: '20px' },
    ],
    fontSizes: [
      { id: 'f_h1', label: 'Tiêu đề lớn', cssVar: '--ds-text-h1', value: '48px' },
      { id: 'f_h2', label: 'Tiêu đề nhỏ', cssVar: '--ds-text-h2', value: '24px' },
      { id: 'f_body', label: 'Chữ thường', cssVar: '--ds-text-body', value: '15px' },
    ],
  },
  {
    id: 'light-minimal',
    name: 'Light Minimal',
    previewSwatches: ['#FFFFFF', '#111827', '#2563EB'],
    colors: [
      { id: 'c_primary', label: 'Màu chính', cssVar: '--ds-primary', value: '#2563EB' },
      { id: 'c_bg', label: 'Màu nền', cssVar: '--ds-bg', value: '#FFFFFF' },
      { id: 'c_surface', label: 'Màu khung', cssVar: '--ds-surface', value: '#F4F4F5' },
      { id: 'c_text', label: 'Màu chữ', cssVar: '--ds-text', value: '#111827' },
      { id: 'c_accent', label: 'Màu nhấn', cssVar: '--ds-accent', value: '#10B981' },
    ],
    radii: [
      { id: 'r_sm', label: 'Nhỏ', cssVar: '--ds-radius-sm', value: '6px' },
      { id: 'r_md', label: 'Vừa', cssVar: '--ds-radius-md', value: '12px' },
      { id: 'r_lg', label: 'Lớn', cssVar: '--ds-radius-lg', value: '24px' },
    ],
    fontSizes: [
      { id: 'f_h1', label: 'Tiêu đề lớn', cssVar: '--ds-text-h1', value: '44px' },
      { id: 'f_h2', label: 'Tiêu đề nhỏ', cssVar: '--ds-text-h2', value: '22px' },
      { id: 'f_body', label: 'Chữ thường', cssVar: '--ds-text-body', value: '15px' },
    ],
  },
  {
    id: 'vibrant-studio',
    name: 'Vibrant Studio',
    previewSwatches: ['#0F0A1E', '#8B5CF6', '#34D399'],
    colors: [
      { id: 'c_primary', label: 'Màu chính', cssVar: '--ds-primary', value: '#8B5CF6' },
      { id: 'c_bg', label: 'Màu nền', cssVar: '--ds-bg', value: '#0F0A1E' },
      { id: 'c_surface', label: 'Màu khung', cssVar: '--ds-surface', value: '#1C1433' },
      { id: 'c_text', label: 'Màu chữ', cssVar: '--ds-text', value: '#F5F3FF' },
      { id: 'c_accent', label: 'Màu nhấn', cssVar: '--ds-accent', value: '#34D399' },
    ],
    radii: [
      { id: 'r_sm', label: 'Nhỏ', cssVar: '--ds-radius-sm', value: '8px' },
      { id: 'r_md', label: 'Vừa', cssVar: '--ds-radius-md', value: '16px' },
      { id: 'r_lg', label: 'Lớn', cssVar: '--ds-radius-lg', value: '28px' },
    ],
    fontSizes: [
      { id: 'f_h1', label: 'Tiêu đề lớn', cssVar: '--ds-text-h1', value: '52px' },
      { id: 'f_h2', label: 'Tiêu đề nhỏ', cssVar: '--ds-text-h2', value: '26px' },
      { id: 'f_body', label: 'Chữ thường', cssVar: '--ds-text-body', value: '16px' },
    ],
  },
];

export function createBrandKitFromTemplate(siteKey: string, templateId: string): BrandKit {
  const tpl = BRAND_KIT_TEMPLATES.find((t) => t.id === templateId) ?? BRAND_KIT_TEMPLATES[0];
  return {
    siteKey,
    updatedAt: new Date().toISOString(),
    colors: tpl.colors.map((c) => ({ ...c })),
    radii: tpl.radii.map((r) => ({ ...r })),
    fontSizes: tpl.fontSizes.map((f) => ({ ...f })),
  };
}

let colorCanvasCtx: CanvasRenderingContext2D | null = null;

function cssColorToHex(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'transparent' || trimmed === 'none') return null;
  if (/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)$/i.test(trimmed)) return null;
  if (/\/\s*0(?:\.0+)?\s*\)$/.test(trimmed)) return null;

  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const directRgb = rgbToHex(trimmed);
  if (directRgb) return directRgb;

  // Handle modern CSS Color 4 formats (oklch, oklab, color(srgb ...), hsl, color-mix) via 1x1 canvas
  // CRITICAL: Verify with CSS.supports('color', trimmed) first so non-colors like "16px" NEVER fall back to #000000!
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('color', trimmed)) {
    return null;
  }
  if (!/^(?:oklch|oklab|lab|lch|hsl|hsla|hwb|color|color-mix)\(/i.test(trimmed)) {
    return null;
  }
  if (typeof document !== 'undefined') {
    try {
      if (!colorCanvasCtx) {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        colorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
      }
      if (colorCanvasCtx) {
        colorCanvasCtx.clearRect(0, 0, 1, 1);
        colorCanvasCtx.fillStyle = '#000000';
        colorCanvasCtx.fillStyle = trimmed;
        colorCanvasCtx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = colorCanvasCtx.getImageData(0, 0, 1, 1).data;
        if (a === 0) return null;
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
      }
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeHex(raw: string): string | null {
  return cssColorToHex(raw);
}

function slugifyCssVar(prefix: string, label: string, fallbackIndex: number): string {
  const ascii = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `--ds-${prefix}-${ascii || fallbackIndex}`;
}

function hexBrightness(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function hexSaturation(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function hexDistance(a: string, b: string): number {
  const ar = Number.parseInt(a.slice(1, 3), 16);
  const ag = Number.parseInt(a.slice(3, 5), 16);
  const ab = Number.parseInt(a.slice(5, 7), 16);
  const br = Number.parseInt(b.slice(1, 3), 16);
  const bg = Number.parseInt(b.slice(3, 5), 16);
  const bb = Number.parseInt(b.slice(5, 7), 16);
  return Math.sqrt((ar - br) ** 2 + (ag - bg) ** 2 + (ab - bb) ** 2);
}

/**
 * Fast synchronous snapshot of the current page's real dominant palette (primary, bg, surface, text, accent).
 * Used to bind templates / uploaded files onto the live page so 1-click theme switching works immediately!
 */
export function detectPageBaselineColors(doc: Document = document): {
  primary: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
} {
  const bgCounts = new Map<string, number>();
  const textCounts = new Map<string, number>();
  const accentCounts = new Map<string, number>();
  const win = doc.defaultView;

  // Detect true page background across html, body, and full-viewport app shells (e.g. YouTube's ytd-app #0F0F0F)
  let detectedBg: string | null = null;
  if (win) {
    const shellCandidates: (Element | null)[] = [
      doc.querySelector('ytd-app, #app, #root, main'),
      doc.body,
      doc.documentElement,
    ];
    for (const shell of shellCandidates) {
      if (!shell) continue;
      const hex = normalizeHex(win.getComputedStyle(shell).backgroundColor);
      if (hex) {
        detectedBg = hex;
        break;
      }
    }
  }

  // Prioritize interactive elements, headings, and brand SVG logos first so large SPAs never miss brand colors!
  const priorityEls = Array.from(
    doc.querySelectorAll('button, a, [role="button"], h1, h2, h3, header, nav, main section, svg path[fill]'),
  ).slice(0, 500);
  const generalEls = Array.from(doc.querySelectorAll('body *')).slice(0, 700);
  const seen = new Set<Element>();
  const allEls: Element[] = [];
  for (const el of [...priorityEls, ...generalEls]) {
    if (!seen.has(el)) {
      seen.add(el);
      allEls.push(el);
    }
  }

  for (const el of allEls) {
    if (el.closest('#lensp-floating-ui-root, #vucc-overlay-root')) continue;
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript') continue;
    if (!win) continue;

    // Pick up brand logo SVG fills (e.g. Cloudflare orange #F6821F, YouTube red #FF0033)
    if (tag === 'path') {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const fillAttr = el.getAttribute('fill') || '';
      const fillHex = normalizeHex(fillAttr);
      if (fillHex && hexSaturation(fillHex) >= 0.35) {
        accentCounts.set(fillHex, (accentCounts.get(fillHex) ?? 0) + 12);
      }
      continue;
    }

    const st = win.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    const bgHex = normalizeHex(st.backgroundColor);
    const txtHex = normalizeHex(st.color);
    const borderHex = st.borderWidth !== '0px' ? normalizeHex(st.borderColor) : null;
    const isCta = tag === 'button' || tag === 'a' || el.getAttribute('role') === 'button';

    if (bgHex) {
      if (hexSaturation(bgHex) >= 0.3) {
        accentCounts.set(bgHex, (accentCounts.get(bgHex) ?? 0) + (isCta ? 25 : 2));
      } else {
        bgCounts.set(bgHex, (bgCounts.get(bgHex) ?? 0) + 1);
      }
    }
    if (txtHex) {
      // Ignore browser unstyled default link blue (#0000EE) & visited purple (#551A8B)
      const isBrowserDefaultLink = txtHex === '#0000EE' || txtHex === '#551A8B';
      if (!isBrowserDefaultLink && hexSaturation(txtHex) >= 0.35) {
        accentCounts.set(txtHex, (accentCounts.get(txtHex) ?? 0) + (isCta ? 3 : 1));
      } else if (!isBrowserDefaultLink) {
        textCounts.set(txtHex, (textCounts.get(txtHex) ?? 0) + 1);
      }
    }
    if (borderHex && hexSaturation(borderHex) >= 0.35) {
      accentCounts.set(borderHex, (accentCounts.get(borderHex) ?? 0) + 2);
    }
  }

  const topAccents = [...accentCounts.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h);
  const topBgs = [...bgCounts.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h);
  const topTexts = [...textCounts.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h);

  const primary = topAccents[0] ?? '#3B82F6';
  const accent =
    topAccents.find((h) => hexDistance(h, primary) > 35) ?? topAccents[1] ?? primary;
  const bg = detectedBg ?? topBgs[0] ?? '#09090B';
  const bgBright = hexBrightness(bg);
  // Pick a surface color in the same light/dark family as bg (never pick pure white #FFFFFF as surface on dark mode!)
  const surface =
    topBgs.find((h) => {
      const dist = hexDistance(h, bg);
      const sameTone = Math.abs(hexBrightness(h) - bgBright) <= 85;
      return dist >= 10 && sameTone;
    }) ?? (bgBright < 128 ? '#18181B' : '#F4F4F5');
  // Pick a text color that actually contrasts with bg (never pick #000000 text on dark #0F0F0F bg!)
  const text =
    topTexts.find((h) => Math.abs(hexBrightness(h) - bgBright) >= 90) ??
    (bgBright < 128 ? '#F4F4F5' : '#111827');

  return { primary, bg, surface, text, accent };
}

/**
 * Binds any BrandKit (Template or Uploaded file) onto the current page's detected baseline colors
 * so changing to Light Minimal / Vibrant Studio immediately recolors the entire live page!
 */
export function bindBrandKitToPageBaseline(kit: BrandKit, doc: Document = document): BrandKit {
  const base = detectPageBaselineColors(doc);
  const win = doc.defaultView;
  const h1El = doc.querySelector('h1');
  const h2El = doc.querySelector('h2');
  const origH1 = h1El && win ? `${Math.round(Number.parseFloat(win.getComputedStyle(h1El).fontSize) || 48)}px` : '48px';
  const origH2 = h2El && win ? `${Math.round(Number.parseFloat(win.getComputedStyle(h2El).fontSize) || 24)}px` : '24px';
  const origBody = win ? `${Math.round(Number.parseFloat(win.getComputedStyle(doc.body).fontSize) || 15)}px` : '15px';

  const roleDefaults = [base.primary, base.bg, base.surface, base.text, base.accent];
  const fontDefaults = [origH1, origH2, origBody];
  const radiusDefaults = ['6px', '12px', '20px'];

  return {
    ...kit,
    colors: kit.colors.map((c, idx) => {
      if (c.originalValue) return c;
      const lower = `${c.id} ${c.cssVar} ${c.label}`.toLowerCase();
      let mappedOrig: string | undefined;
      if (/primary|chính/.test(lower)) mappedOrig = base.primary;
      else if (/\bbg\b|background|nền/.test(lower)) mappedOrig = base.bg;
      else if (/surface|card|khung/.test(lower)) mappedOrig = base.surface;
      else if (/text|chữ/.test(lower)) mappedOrig = base.text;
      else if (/accent|nhấn/.test(lower)) mappedOrig = base.accent;
      else if (idx < roleDefaults.length) mappedOrig = roleDefaults[idx];
      return mappedOrig ? { ...c, originalValue: mappedOrig } : c;
    }),
    radii: kit.radii.map((r, idx) =>
      r.originalValue ? r : { ...r, originalValue: radiusDefaults[idx] ?? r.value },
    ),
    fontSizes: kit.fontSizes.map((f, idx) =>
      f.originalValue ? f : { ...f, originalValue: fontDefaults[idx] ?? f.value },
    ),
  };
}

/**
 * 3-layer automatic whole-site scanner (0 AI tokens):
 * Layer 1: Priority interactive elements + headings + DOM computed styles (up to 1,100 visible nodes)
 * Layer 2: Background same-origin fetch of up to 6 main nav/footer subpages
 * Layer 3: Smart semantic role labeling (Màu chính, Màu nền, Màu khung, Màu chữ, Màu nhấn)
 */
export async function scanWholeSiteBrandKit(
  siteKey: string,
  doc: Document = document,
): Promise<BrandKit> {
  // Always clear any temporary Brand Kit live preview before scanning so we read the TRUE original site!
  resetBrandKitLiveFromDocument(doc);
  const baseline = detectPageBaselineColors(doc);
  const accentCounts = new Map<string, number>();
  const radiusCounts = new Map<string, number>();
  let h1Size = '48px';
  let h2Size = '24px';
  let bodySize = '15px';

  const win = doc.defaultView;
  if (win) {
    const bs = win.getComputedStyle(doc.body).fontSize;
    if (bs && /^\d/.test(bs)) bodySize = `${Math.round(Number.parseFloat(bs))}px`;
  }

  const elements = Array.from(
    doc.querySelectorAll('h1, h2, button, a, [role="button"], section, article, div'),
  ).slice(0, 600);
  for (const el of elements) {
    if (el.closest('#lensp-floating-ui-root, #vucc-overlay-root')) continue;
    const tag = el.tagName.toLowerCase();
    if (!win) continue;

    const st = win.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    if (st.borderRadius && /^\d+(?:\.\d+)?px$/.test(st.borderRadius)) {
      const n = Math.round(Number.parseFloat(st.borderRadius));
      if (n >= 4 && n <= 32) {
        const key = `${n}px`;
        radiusCounts.set(key, (radiusCounts.get(key) ?? 0) + 1);
      }
    }
    if (tag === 'h1' && st.fontSize) h1Size = `${Math.round(Number.parseFloat(st.fontSize))}px`;
    if (tag === 'h2' && st.fontSize) h2Size = `${Math.round(Number.parseFloat(st.fontSize))}px`;
  }

  // Layer 2: Auto-crawl up to 6 same-origin nav/footer subpages in background (read-only)
  let scannedPagesCount = 1;
  try {
    const origin = win?.location?.origin;
    if (origin && origin.startsWith('http') && typeof fetch === 'function') {
      const candidateUrls = new Set<string>();
      const links = Array.from(doc.querySelectorAll('header a[href], nav a[href], footer a[href]'));
      for (const a of links) {
        const href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
        try {
          const parsedUrl: URL = new URL(href, origin);
          if (parsedUrl.origin !== origin) continue;
          if (/logout|signout|delete|remove|auth/i.test(parsedUrl.pathname)) continue;
          if (parsedUrl.pathname === win.location.pathname) continue;
          candidateUrls.add(parsedUrl.href);
          if (candidateUrls.size >= 6) break;
        } catch {
          // ignore invalid URL
        }
      }

      const hexRe = /#[0-9a-fA-F]{6}\b/g;
      await Promise.all(
        Array.from(candidateUrls).map(async (url) => {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 2000);
            const res = await fetch(url, { credentials: 'same-origin', signal: ctrl.signal });
            clearTimeout(timer);
            if (!res.ok) return;
            const html = await res.text();
            scannedPagesCount += 1;
            const matches = html.match(hexRe) ?? [];
            for (const m of matches.slice(0, 60)) {
              const hex = m.toUpperCase();
              if (hexSaturation(hex) >= 0.4) {
                accentCounts.set(hex, (accentCounts.get(hex) ?? 0) + 1);
              }
            }
          } catch {
            // ignore network/timeout errors on subpages
          }
        }),
      );
    }
  } catch {
    // ignore crawl errors
  }

  const extraSubpageAccents = [...accentCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([h]) => h);
  const primaryHex = baseline.primary;
  const accentHex =
    baseline.accent !== primaryHex
      ? baseline.accent
      : extraSubpageAccents.find((h) => hexDistance(h, primaryHex) > 35) ?? baseline.accent;
  const bgHex = baseline.bg;
  const surfaceHex = baseline.surface;
  const textHex = baseline.text;

  const scannedColors: BrandColorItem[] = [
    { id: 'c_primary', label: 'Màu chính', cssVar: '--ds-primary', value: primaryHex, originalValue: primaryHex },
    { id: 'c_bg', label: 'Màu nền', cssVar: '--ds-bg', value: bgHex, originalValue: bgHex },
    { id: 'c_surface', label: 'Màu khung', cssVar: '--ds-surface', value: surfaceHex, originalValue: surfaceHex },
    { id: 'c_text', label: 'Màu chữ', cssVar: '--ds-text', value: textHex, originalValue: textHex },
    { id: 'c_accent', label: 'Màu nhấn', cssVar: '--ds-accent', value: accentHex, originalValue: accentHex },
  ];

  const sortedRadii = [...radiusCounts.entries()]
    .sort((a, b) => Number.parseInt(a[0], 10) - Number.parseInt(b[0], 10))
    .map(([r]) => r);

  const rSm = sortedRadii[0] ?? '6px';
  const rMd = sortedRadii[Math.floor(sortedRadii.length / 2)] ?? '12px';
  const rLg = sortedRadii[sortedRadii.length - 1] ?? '20px';

  const radii: BrandScaleItem[] = [
    { id: 'r_sm', label: 'Nhỏ', cssVar: '--ds-radius-sm', value: rSm, originalValue: rSm },
    { id: 'r_md', label: 'Vừa', cssVar: '--ds-radius-md', value: rMd, originalValue: rMd },
    { id: 'r_lg', label: 'Lớn', cssVar: '--ds-radius-lg', value: rLg, originalValue: rLg },
  ];

  const fontSizes: BrandScaleItem[] = [
    { id: 'f_h1', label: 'Tiêu đề lớn', cssVar: '--ds-text-h1', value: h1Size, originalValue: h1Size },
    { id: 'f_h2', label: 'Tiêu đề nhỏ', cssVar: '--ds-text-h2', value: h2Size, originalValue: h2Size },
    { id: 'f_body', label: 'Chữ thường', cssVar: '--ds-text-body', value: bodySize, originalValue: bodySize },
  ];

  return {
    siteKey,
    updatedAt: new Date().toISOString(),
    scannedPagesCount,
    colors: scannedColors,
    radii,
    fontSizes,
  };
}

/**
 * Parses .css (:root / @theme), .json (Figma Variables / W3C DTCG / flat), or .md (DESIGN.md)
 * into a clean BrandKit ready for live sync.
 */
export function parseBrandKitFile(siteKey: string, filename: string, content: string): BrandKit {
  const lowerName = filename.toLowerCase();
  const colors: BrandColorItem[] = [];
  const radii: BrandScaleItem[] = [];
  const fontSizes: BrandScaleItem[] = [];

  const pushColor = (label: string, hexRaw: string, explicitVar?: string) => {
    const hex = normalizeHex(hexRaw);
    if (!hex) return;
    if (colors.some((c) => c.label.toLowerCase() === label.toLowerCase())) return;
    colors.push({
      id: `c_${colors.length}_${Date.now().toString(36)}`,
      label: label.trim() || `Màu ${colors.length + 1}`,
      cssVar: explicitVar || slugifyCssVar('color', label, colors.length + 1),
      value: hex,
    });
  };

  const pushRadius = (label: string, val: string, explicitVar?: string) => {
    if (!/^\d+(?:\.\d+)?(px|rem)$/i.test(val.trim())) return;
    radii.push({
      id: `r_${radii.length}_${Date.now().toString(36)}`,
      label: label.trim() || `Bo ${radii.length + 1}`,
      cssVar: explicitVar || slugifyCssVar('radius', label, radii.length + 1),
      value: val.trim(),
    });
  };

  const pushFont = (label: string, val: string, explicitVar?: string) => {
    if (!/^\d+(?:\.\d+)?(px|rem)$/i.test(val.trim())) return;
    fontSizes.push({
      id: `f_${fontSizes.length}_${Date.now().toString(36)}`,
      label: label.trim() || `Chữ ${fontSizes.length + 1}`,
      cssVar: explicitVar || slugifyCssVar('text', label, fontSizes.length + 1),
      value: val.trim(),
    });
  };

  if (lowerName.endsWith('.json') || content.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(content) as Record<string, unknown>;
      const walk = (obj: Record<string, unknown>, path: string[]) => {
        for (const [k, v] of Object.entries(obj)) {
          if (k.startsWith('$')) continue;
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            const rec = v as Record<string, unknown>;
            const tokenVal = rec.$value ?? rec.value;
            if (typeof tokenVal === 'string') {
              const fullName = [...path, k].join(' ');
              if (normalizeHex(tokenVal)) {
                pushColor(k, tokenVal);
              } else if (/radius|round/i.test(fullName)) {
                pushRadius(k, tokenVal);
              } else if (/font|text|size|heading|body/i.test(fullName)) {
                pushFont(k, tokenVal);
              }
            } else {
              walk(rec, [...path, k]);
            }
          } else if (typeof v === 'string') {
            const fullName = [...path, k].join(' ');
            if (normalizeHex(v)) {
              pushColor(k, v);
            } else if (/radius|round/i.test(fullName)) {
              pushRadius(k, v);
            } else if (/font|text|size|heading|body/i.test(fullName)) {
              pushFont(k, v);
            }
          }
        }
      };
      walk(parsed, []);
    } catch {
      // Fallback to regex parsing below
    }
  } else if (lowerName.endsWith('.css') || /--[a-z0-9-]+\s*:/i.test(content)) {
    const varRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;}\n]+);/g;
    let m: RegExpExecArray | null;
    while ((m = varRe.exec(content)) !== null) {
      const cssVar = m[1].trim();
      const val = m[2].trim();
      const friendly = cssVar
        .replace(/^--(ds|color|theme|brand|radius|text|font)-?/i, '')
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      if (normalizeHex(val)) {
        pushColor(friendly || cssVar, val, cssVar);
      } else if (/radius|round/i.test(cssVar)) {
        pushRadius(friendly || cssVar, val, cssVar);
      } else if (/font|text|size|h1|h2|body/i.test(cssVar)) {
        pushFont(friendly || cssVar, val, cssVar);
      }
    }
  }

  // Markdown / plain text fallback (e.g. DESIGN.md: "- Primary: #3B82F6")
  if (colors.length === 0) {
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      const hexMatch = line.match(/#[0-9a-fA-F]{3,6}\b/);
      if (hexMatch) {
        const label = line
          .replace(hexMatch[0], '')
          .replace(/^[\s\-*#]+/, '')
          .replace(/[:`*|]+/g, ' ')
          .trim()
          .slice(0, 28);
        pushColor(label || `Màu ${colors.length + 1}`, hexMatch[0]);
        continue;
      }
      const pxMatch = line.match(/(\d+(?:\.\d+)?px)/i);
      if (pxMatch) {
        const label = line
          .replace(pxMatch[0], '')
          .replace(/^[\s\-*#]+/, '')
          .replace(/[:`*|]+/g, ' ')
          .trim()
          .slice(0, 24);
        if (/bo|radius|round/i.test(line)) {
          pushRadius(label || 'Bo góc', pxMatch[1]);
        } else if (/chữ|font|text|tiêu đề|heading|body/i.test(line)) {
          pushFont(label || 'Cỡ chữ', pxMatch[1]);
        }
      }
    }
  }

  const fallback = createBrandKitFromTemplate(siteKey, 'dark-saas');
  return {
    siteKey,
    updatedAt: new Date().toISOString(),
    colors: colors.length > 0 ? colors.slice(0, 12) : fallback.colors,
    radii: radii.length > 0 ? radii.slice(0, 6) : fallback.radii,
    fontSizes: fontSizes.length > 0 ? fontSizes.slice(0, 6) : fallback.fontSizes,
  };
}

export function exportBrandKitToCss(kit: BrandKit): string {
  const lines = [
    '/* === LENSP_BRAND_KIT_START === */',
    ':root {',
    ...kit.colors.map((c) => `  ${c.cssVar}: ${c.value}; /* ${c.label} */`),
    ...kit.radii.map((r) => `  ${r.cssVar}: ${r.value}; /* ${r.label} */`),
    ...kit.fontSizes.map((f) => `  ${f.cssVar}: ${f.value}; /* ${f.label} */`),
    '}',
    '/* === LENSP_BRAND_KIT_END === */',
  ];
  return lines.join('\n');
}

export function exportBrandKitToJson(kit: BrandKit): string {
  const out: Record<string, Record<string, { $value: string; $type: string; label: string }>> = {
    color: {},
    radius: {},
    fontSize: {},
  };
  kit.colors.forEach((c) => {
    out.color[c.cssVar.replace(/^--/, '')] = { $value: c.value, $type: 'color', label: c.label };
  });
  kit.radii.forEach((r) => {
    out.radius[r.cssVar.replace(/^--/, '')] = { $value: r.value, $type: 'dimension', label: r.label };
  });
  kit.fontSizes.forEach((f) => {
    out.fontSize[f.cssVar.replace(/^--/, '')] = { $value: f.value, $type: 'dimension', label: f.label };
  });
  return JSON.stringify(out, null, 2);
}

export function patchBrandKitIntoCssSource(source: string, kit: BrandKit): string {
  const block = exportBrandKitToCss(kit);
  const markerRe = /\/\*\s*===\s*LENSP_BRAND_KIT_START\s*===\s*\*\/[\s\S]*?\/\*\s*===\s*LENSP_BRAND_KIT_END\s*===\s*\*\//;
  if (markerRe.test(source)) {
    return source.replace(markerRe, block);
  }
  return `${source.trimEnd()}\n\n${block}\n`;
}

export function buildBrandKitPromptContext(kit: BrandKit | null): string {
  if (!kit || kit.colors.length === 0) return '';
  const colorSummary = kit.colors.map((c) => `${c.label}: ${c.value} (${c.cssVar})`).join(' | ');
  const radiusSummary = kit.radii.map((r) => `${r.label}: ${r.value}`).join(' | ');
  return `[LensP Project Brand Kit]\n- Colors: ${colorSummary}\n- Radius: ${radiusSummary}\n(Hãy ưu tiên dùng đúng bảng màu & bo góc này khi chỉnh sửa UI.)`;
}

/**
 * Live 1-click site-wide preview:
 * 1. Auto-binds template/uploaded colors to the page's real baseline palette if originalValue is missing
 * 2. Updates :root CSS variables immediately
 * 3. Remaps live DOM elements matching originalValue (within RGB distance <= 26) -> var(--ds-...)!
 */
export function applyBrandKitLiveToDocument(kit: BrandKit, doc: Document = document): number {
  const boundKit = kit.colors.some((c) => !c.originalValue)
    ? bindBrandKitToPageBaseline(kit, doc)
    : kit;

  let styleEl = doc.getElementById(LENSP_BRAND_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = doc.createElement('style');
    styleEl.id = LENSP_BRAND_STYLE_ID;
    (doc.head || doc.documentElement).appendChild(styleEl);
  }
  styleEl.textContent = exportBrandKitToCss(boundKit);

  const remaps = boundKit.colors.filter(
    (c) => c.originalValue && c.originalValue.toUpperCase() !== c.value.toUpperCase(),
  );
  const changedFonts = boundKit.fontSizes.filter(
    (f) => f.originalValue && f.originalValue !== f.value,
  );
  const changedRadii = boundKit.radii.filter(
    (r) => r.originalValue && r.originalValue !== r.value,
  );
  if (remaps.length === 0 && changedFonts.length === 0 && changedRadii.length === 0) return 0;

  const win = doc.defaultView;
  if (!win) return 0;

  const findBestMatch = (hex: string | null, existingId?: string) => {
    if (existingId) {
      const byId = remaps.find((c) => c.id === existingId);
      if (byId) return byId;
    }
    if (!hex) return null;
    let best: (typeof remaps)[number] | null = null;
    let bestDist = Infinity;
    for (const c of remaps) {
      const orig = c.originalValue!.toUpperCase();
      const dist = hexDistance(hex, orig);
      const maxDist = hexSaturation(orig) >= 0.35 ? 36 : 16;
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    return best;
  };

  let touched = 0;
  const nodes = Array.from(doc.querySelectorAll('body, body *')).slice(0, 900);
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.closest('#lensp-floating-ui-root, #vucc-overlay-root')) continue;
    const st = win.getComputedStyle(node);
    const bgHex = normalizeHex(st.backgroundColor);
    const colorHex = normalizeHex(st.color);
    const borderHex = normalizeHex(st.borderColor);

    const bgMatch = findBestMatch(bgHex, node.dataset.lenspBrandBg);
    if (bgMatch) {
      node.dataset.lenspBrandBg = bgMatch.id;
      node.style.setProperty('background-color', `var(${bgMatch.cssVar})`, 'important');
      touched += 1;
    }

    const txtMatch = findBestMatch(colorHex, node.dataset.lenspBrandText);
    if (txtMatch) {
      node.dataset.lenspBrandText = txtMatch.id;
      node.style.setProperty('color', `var(${txtMatch.cssVar})`, 'important');
      touched += 1;
    }

    const borderMatch = findBestMatch(borderHex, node.dataset.lenspBrandBorder);
    if (borderMatch) {
      node.dataset.lenspBrandBorder = borderMatch.id;
      node.style.setProperty('border-color', `var(${borderMatch.cssVar})`, 'important');
      touched += 1;
    }

    // Live typography preview for H1 / H2 / Body when user edits Cỡ chữ
    if (changedFonts.length > 0) {
      const tag = node.tagName.toLowerCase();
      const matchedFont =
        tag === 'h1'
          ? changedFonts.find((f) => f.id === 'f_h1' || /h1|lớn/i.test(`${f.cssVar} ${f.label}`))
          : tag === 'h2'
            ? changedFonts.find((f) => f.id === 'f_h2' || /h2|nhỏ/i.test(`${f.cssVar} ${f.label}`))
            : tag === 'p'
              ? changedFonts.find((f) => f.id === 'f_body' || /body|thường/i.test(`${f.cssVar} ${f.label}`))
              : undefined;
      if (matchedFont) {
        node.dataset.lenspBrandFont = matchedFont.id;
        node.style.setProperty('font-size', `var(${matchedFont.cssVar})`, 'important');
        touched += 1;
      }
    }

    // Live radius preview when user edits Bo góc
    if (changedRadii.length > 0) {
      const currentRadius = st.borderRadius;
      const radiusMatch =
        (node.dataset.lenspBrandRadius
          ? changedRadii.find((r) => r.id === node.dataset.lenspBrandRadius)
          : undefined) ??
        changedRadii.find((r) => r.originalValue && currentRadius === r.originalValue);
      if (radiusMatch) {
        node.dataset.lenspBrandRadius = radiusMatch.id;
        node.style.setProperty('border-radius', `var(${radiusMatch.cssVar})`, 'important');
        touched += 1;
      }
    }
  }
  return touched;
}

/**
 * Cleanly removes all live Brand Kit DOM overrides and injected :root variables (used by Ctrl+Z undo & Rescan).
 */
export function resetBrandKitLiveFromDocument(doc: Document = document): void {
  doc.getElementById(LENSP_BRAND_STYLE_ID)?.remove();
  const nodes = Array.from(
    doc.querySelectorAll(
      '[data-lensp-brand-bg], [data-lensp-brand-text], [data-lensp-brand-border], [data-lensp-brand-font], [data-lensp-brand-radius]',
    ),
  );
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.dataset.lenspBrandBg) {
      node.style.removeProperty('background-color');
      delete node.dataset.lenspBrandBg;
    }
    if (node.dataset.lenspBrandText) {
      node.style.removeProperty('color');
      delete node.dataset.lenspBrandText;
    }
    if (node.dataset.lenspBrandBorder) {
      node.style.removeProperty('border-color');
      delete node.dataset.lenspBrandBorder;
    }
    if (node.dataset.lenspBrandFont) {
      node.style.removeProperty('font-size');
      delete node.dataset.lenspBrandFont;
    }
    if (node.dataset.lenspBrandRadius) {
      node.style.removeProperty('border-radius');
      delete node.dataset.lenspBrandRadius;
    }
  }
}

/**
 * Replaces mapped hardcoded hex colors inside a JSX/TSX source file when user clicks "Lưu & Đồng bộ toàn dự án".
 */
export function patchBrandKitColorsInTsxSource(source: string, kit: BrandKit): {
  updated: string;
  replacements: number;
} {
  let updated = source;
  let replacements = 0;
  for (const c of kit.colors) {
    if (!c.originalValue) continue;
    const orig = c.originalValue.trim().toLowerCase();
    const next = c.value.trim().toLowerCase();
    if (!orig || orig === next) continue;
    const re = new RegExp(orig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = updated.match(re);
    if (matches && matches.length > 0) {
      updated = updated.replace(re, next);
      replacements += matches.length;
    }
  }
  return { updated, replacements };
}
