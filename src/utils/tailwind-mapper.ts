import type { SupportedCssProperty } from '../types/messages';

const TAILWIND_PREFIX_MAP: Record<SupportedCssProperty, RegExp[]> = {
  backgroundColor: [/^bg-(?!opacity|clip|origin|repeat|no-repeat|blend|fixed|local|scroll|auto|cover|contain|center|top|bottom|left|right|none|gradient)/],
  color: [/^text-(?!xs|sm|base|lg|xl|[2-6]xl|left|center|right|justify|wrap|nowrap|ellipsis|clip|balance|pretty|\[\d)/],
  padding: [/^p[xytrbl]?-/],
  gap: [/^gap(?:-[xy])?-/],
  borderRadius: [/^rounded(?:-[trbl]{1,2})?(?:-|$)/],
  boxShadow: [/^shadow(?:-|$)/],
  fontSize: [/^text-(?:xs|sm|base|lg|xl|[2-6]xl|\[\d[^\]]*\])$/],
  fontWeight: [/^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$/],
  fontStyle: [/^(?:italic|not-italic)$/],
  textAlign: [/^text-(?:left|center|right|justify)$/],
  width: [/^w-/],
  maxWidth: [/^max-w-/],
  height: [/^h-/],
  display: [/^(?:block|inline-block|inline|flex|inline-flex|grid|hidden)$/],
  flexDirection: [/^flex-(?:row|row-reverse|col|col-reverse)$/],
  justifyContent: [/^justify-(?:start|end|center|between|around|evenly)$/],
  alignItems: [/^items-(?:start|end|center|baseline|stretch)$/],
  opacity: [/^opacity-/],
  backdropFilter: [/^backdrop-blur(?:-|$)/],
  border: [/^border(?:-[0248]|-white|-black|-zinc|-slate|-gray|-blue|-indigo|-violet|-emerald|-\[.+?\])?$/],
  transition: [/^transition(?:-|$)/, /^duration-/],
  animation: [/^animate-/],
  hoverEffect: [],
  textContent: [],
};

export const TAILWIND_MAX_W_PRESETS: { label: string; twClass: string; px: number }[] = [
  { label: 'sm', twClass: 'max-w-sm', px: 384 },
  { label: 'md', twClass: 'max-w-md', px: 448 },
  { label: 'lg', twClass: 'max-w-lg', px: 512 },
  { label: 'xl', twClass: 'max-w-xl', px: 576 },
  { label: '2xl', twClass: 'max-w-2xl', px: 672 },
  { label: '3xl', twClass: 'max-w-3xl', px: 768 },
  { label: '4xl', twClass: 'max-w-4xl', px: 896 },
  { label: '5xl', twClass: 'max-w-5xl', px: 1024 },
  { label: '6xl', twClass: 'max-w-6xl', px: 1152 },
  { label: '7xl', twClass: 'max-w-7xl', px: 1280 },
];

export function snapPxToTailwindMaxWidth(
  px: number,
  thresholdPx = 14,
): { px: number; twClass?: string } {
  const clamped = Math.max(48, Math.round(px));
  for (const preset of TAILWIND_MAX_W_PRESETS) {
    if (Math.abs(clamped - preset.px) <= thresholdPx) {
      return { px: preset.px, twClass: preset.twClass };
    }
  }
  return { px: clamped };
}

export function extractTailwindTokensForProperty(
  classNames: string[],
  property: SupportedCssProperty,
): string[] {
  const patterns = TAILWIND_PREFIX_MAP[property] ?? [];
  return classNames.filter((cls) => {
    const base = cls.includes(':') ? cls.split(':').pop() ?? cls : cls;
    return patterns.some((re) => re.test(base));
  });
}

export function suggestTailwindClass(property: SupportedCssProperty, cssValue: string): string | null {
  const v = cssValue.trim().toLowerCase();
  if (property === 'fontSize') {
    const map: Record<string, string> = {
      '12px': 'text-xs',
      '14px': 'text-sm',
      '16px': 'text-base',
      '18px': 'text-lg',
      '20px': 'text-xl',
      '24px': 'text-2xl',
      '30px': 'text-3xl',
      '36px': 'text-4xl',
      '48px': 'text-5xl',
    };
    return map[v] ?? `text-[${v}]`;
  }
  if (property === 'fontWeight') {
    const map: Record<string, string> = {
      '100': 'font-thin',
      '200': 'font-extralight',
      '300': 'font-light',
      '400': 'font-normal',
      normal: 'font-normal',
      '500': 'font-medium',
      '600': 'font-semibold',
      '700': 'font-bold',
      bold: 'font-bold',
      '800': 'font-extrabold',
      '900': 'font-black',
    };
    return map[v] ?? `font-[${v}]`;
  }
  if (property === 'fontStyle') {
    return v === 'italic' ? 'italic' : 'not-italic';
  }
  if (property === 'textAlign') {
    const map: Record<string, string> = {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
      justify: 'text-justify',
    };
    return map[v] ?? null;
  }
  if (property === 'display') {
    const map: Record<string, string> = {
      flex: 'flex',
      'inline-flex': 'inline-flex',
      block: 'block',
      grid: 'grid',
      hidden: 'hidden',
      none: 'hidden',
    };
    return map[v] ?? null;
  }
  if (property === 'flexDirection') {
    const map: Record<string, string> = {
      row: 'flex-row',
      'row-reverse': 'flex-row-reverse',
      column: 'flex-col',
      'column-reverse': 'flex-col-reverse',
    };
    return map[v] ?? null;
  }
  if (property === 'justifyContent') {
    const map: Record<string, string> = {
      'flex-start': 'justify-start',
      start: 'justify-start',
      center: 'justify-center',
      'flex-end': 'justify-end',
      end: 'justify-end',
      'space-between': 'justify-between',
      'space-around': 'justify-around',
      'space-evenly': 'justify-evenly',
    };
    return map[v] ?? null;
  }
  if (property === 'alignItems') {
    const map: Record<string, string> = {
      'flex-start': 'items-start',
      start: 'items-start',
      center: 'items-center',
      'flex-end': 'items-end',
      end: 'items-end',
      stretch: 'items-stretch',
      baseline: 'items-baseline',
    };
    return map[v] ?? null;
  }
  if (property === 'maxWidth') {
    if (v === 'none' || v === '100%') return 'max-w-none';
    const pxMatch = v.match(/^(\d+(?:\.\d+)?)px$/);
    if (pxMatch) {
      const n = Math.round(Number(pxMatch[1]));
      const preset = TAILWIND_MAX_W_PRESETS.find((p) => p.px === n);
      if (preset) return preset.twClass;
    }
    return `max-w-[${v}]`;
  }
  if (property === 'borderRadius') {
    const map: Record<string, string> = {
      '0px': 'rounded-none',
      '4px': 'rounded',
      '8px': 'rounded-lg',
      '12px': 'rounded-xl',
      '16px': 'rounded-2xl',
      '24px': 'rounded-3xl',
      '9999px': 'rounded-full',
    };
    return map[v] ?? `rounded-[${v}]`;
  }
  if (property === 'gap') {
    const map: Record<string, string> = {
      '0px': 'gap-0',
      '4px': 'gap-1',
      '8px': 'gap-2',
      '12px': 'gap-3',
      '16px': 'gap-4',
      '20px': 'gap-5',
      '24px': 'gap-6',
      '32px': 'gap-8',
    };
    return map[v] ?? `gap-[${v}]`;
  }
  if (property === 'padding') {
    const map: Record<string, string> = {
      '0px': 'p-0',
      '4px': 'p-1',
      '8px': 'p-2',
      '12px': 'p-3',
      '16px': 'p-4',
      '20px': 'p-5',
      '24px': 'p-6',
      '32px': 'p-8',
      '4px 8px': 'px-2 py-1',
      '8px 12px': 'px-3 py-2',
      '12px 16px': 'px-4 py-3',
      '14px 22px': 'px-[22px] py-[14px]',
      '16px 24px': 'px-6 py-4',
      '20px 32px': 'px-8 py-5',
      '24px 40px': 'px-10 py-6',
    };
    return map[v] ?? `p-[${v.replace(/\s+/g, '_')}]`;
  }
  if (property === 'backgroundColor') {
    return v === 'transparent' ? 'bg-transparent' : `bg-[${cssValue.trim()}]`;
  }
  if (property === 'color') {
    return `text-[${cssValue.trim()}]`;
  }
  if (property === 'width') {
    if (v === 'auto') return 'w-auto';
    if (v === '100%') return 'w-full';
    return `w-[${v}]`;
  }
  if (property === 'height') {
    if (v === 'auto') return 'h-auto';
    if (v === '100%') return 'h-full';
    return `h-[${v}]`;
  }
  if (property === 'boxShadow') {
    if (v === 'none') return 'shadow-none';
    if (v === '0 2px 8px rgba(0, 0, 0, 0.16)') return 'shadow-sm';
    if (v === '0 10px 28px rgba(0, 0, 0, 0.26)') return 'shadow-lg';
    if (v === '0 20px 48px rgba(0, 0, 0, 0.38)') return 'shadow-2xl';
    return `shadow-[${v.replace(/\s+/g, '_')}]`;
  }
  if (property === 'opacity') {
    const num = Number.parseFloat(v);
    if (!Number.isNaN(num)) {
      const pct = Math.round(num <= 1 ? num * 100 : num);
      return `opacity-${Math.min(100, Math.max(0, pct))}`;
    }
    return null;
  }
  if (property === 'backdropFilter') {
    const map: Record<string, string> = {
      none: 'backdrop-blur-none',
      'blur(4px)': 'backdrop-blur-sm',
      'blur(8px)': 'backdrop-blur',
      'blur(12px)': 'backdrop-blur-md',
      'blur(16px)': 'backdrop-blur-lg',
      'blur(24px)': 'backdrop-blur-xl',
    };
    return map[v] ?? `backdrop-blur-[${v.replace(/^blur\(|\)$/g, '')}]`;
  }
  if (property === 'border') {
    if (v === 'none' || v.startsWith('0px')) return 'border-0';
    const match = v.match(/^(\d+)px\s+solid\s+(.+)$/i);
    if (match) {
      const widthCls = match[1] === '1' ? 'border' : `border-${match[1]}`;
      const color = match[2].trim().replace(/\s+/g, '');
      return `${widthCls} border-[${color}]`;
    }
    return 'border border-white/15';
  }
  if (property === 'transition') {
    if (v === 'none') return 'transition-none';
    if (v.includes('150ms')) return 'transition-all duration-150 ease-out';
    if (v.includes('500ms')) return 'transition-all duration-500 ease-out';
    return 'transition-all duration-300 ease-out';
  }
  if (property === 'animation') {
    if (v === 'none') return 'animate-none';
    if (v.includes('fade-up')) return 'animate-[fade-up_500ms_cubic-bezier(0.16,1,0.3,1)_both]';
    if (v.includes('blur-in')) return 'animate-[blur-in_500ms_cubic-bezier(0.16,1,0.3,1)_both]';
    if (v.includes('zoom-in')) return 'animate-[zoom-in_400ms_cubic-bezier(0.16,1,0.3,1)_both]';
    if (v.includes('float')) return 'animate-[float_3.2s_ease-in-out_infinite]';
    if (v.includes('pulse-glow')) return 'animate-[pulse-glow_2.4s_ease-in-out_infinite]';
    return null;
  }
  if (property === 'hoverEffect') {
    const map: Record<string, string> = {
      lift: 'transition-all duration-200 hover:-translate-y-1 hover:shadow-lg',
      scale: 'transition-transform duration-200 hover:scale-[1.03] active:scale-[0.99]',
      glow: 'transition-all duration-200 hover:shadow-[0_0_26px_rgba(59,130,246,0.5)]',
      shimmer: 'relative overflow-hidden transition-all duration-300',
    };
    return map[v] ?? null;
  }
  return null;
}

/**
 * Deterministic 0-token Tailwind patcher for JSX/TSX source files.
 * Locates the target element by its unique text snippet or class signature and updates Tailwind classes cleanly.
 */
export function patchTailwindClassesInSource(
  source: string,
  opts: {
    tagName: string;
    textSnippet: string;
    existingClasses: string[];
    changes: { property: SupportedCssProperty; cssAfter: string }[];
  },
): { updated: string; appliedCount: number } {
  const { tagName, textSnippet, existingClasses, changes } = opts;
  if (changes.length === 0) return { updated: source, appliedCount: 0 };

  // Build candidate replacement class list for each change
  const classOps: { property: SupportedCssProperty; nextClass: string }[] = [];
  for (const chg of changes) {
    const nextClass = suggestTailwindClass(chg.property, chg.cssAfter);
    if (nextClass) {
      classOps.push({ property: chg.property, nextClass });
    }
  }
  if (classOps.length === 0) return { updated: source, appliedCount: 0 };

  const applyClassOps = (rawClassStr: string): string => {
    let tokens = rawClassStr.trim().split(/\s+/).filter(Boolean);
    for (const op of classOps) {
      const patterns = TAILWIND_PREFIX_MAP[op.property] ?? [];
      tokens = tokens.filter((cls) => {
        // Keep responsive/state variants untouched (sm:, md:, hover:), only replace base class
        if (cls.includes(':')) return true;
        return !patterns.some((re) => re.test(cls));
      });
      tokens.push(op.nextClass);
    }
    return tokens.join(' ');
  };

  // Strategy 1: Find opening tag `<tagName ... className="..." ...>` near textSnippet
  const cleanSnippet = textSnippet.trim().slice(0, 40);
  const tagRe = new RegExp(`<${tagName}\\b[^>]*>`, 'g');
  let bestMatch: { start: number; end: number; tag: string; score: number } | null = null;
  let m: RegExpExecArray | null;

  while ((m = tagRe.exec(source)) !== null) {
    const tag = m[0];
    const start = m.index;
    const end = start + tag.length;
    let score = 0;

    // Check class overlap (supports static "..." / '...' AND template literal `... ${...}`)
    const staticClsMatch = tag.match(/className=(?:"([^"]*)"|'([^']*)')/);
    const tmplClsMatch = tag.match(/className=\{\s*`([^`$]*)/);
    const tagClasses = (staticClsMatch?.[1] ?? staticClsMatch?.[2] ?? tmplClsMatch?.[1] ?? '')
      .split(/\s+/)
      .filter(Boolean);
    if (existingClasses.length > 0 && tagClasses.length > 0) {
      const overlap = existingClasses.filter((c) => tagClasses.includes(c)).length;
      score += overlap * 3;
    }

    // Check proximity to textSnippet (within next 260 chars after opening tag)
    if (cleanSnippet.length >= 4) {
      const afterWindow = source.slice(end, end + 260);
      if (afterWindow.includes(cleanSnippet)) {
        score += 50;
      } else {
        const words = cleanSnippet.split(/\s+/).filter((w) => w.length >= 3).slice(0, 4);
        const matchedWords = words.filter((w) => afterWindow.includes(w)).length;
        if (matchedWords >= 2) score += matchedWords * 10;
      }
    }

    if (score > (bestMatch?.score ?? 0)) {
      bestMatch = { start, end, tag, score };
    }
  }

  if (!bestMatch || bestMatch.score < 6) {
    return { updated: source, appliedCount: 0 };
  }

  const { start, end, tag } = bestMatch;
  let nextTag: string;
  const clsAttrRe = /className=(?:"([^"]*)"|'([^']*)')/;
  const tmplAttrRe = /className=\{\s*`([^`$]*)([\s\S]*?)`\s*\}/;
  const clsMatch = tag.match(clsAttrRe);
  const tmplMatch = tag.match(tmplAttrRe);

  if (clsMatch) {
    const currentVal = clsMatch[1] ?? clsMatch[2] ?? '';
    const nextVal = applyClassOps(currentVal);
    nextTag = tag.replace(clsAttrRe, `className="${nextVal}"`);
  } else if (tmplMatch) {
    // Safely patch only the static prefix of a template literal `static classes ${dynamic}`
    const staticPrefix = tmplMatch[1] ?? '';
    const dynamicTail = tmplMatch[2] ?? '';
    const nextStatic = applyClassOps(staticPrefix);
    const sep = dynamicTail && !dynamicTail.startsWith(' ') ? ' ' : '';
    nextTag = tag.replace(tmplAttrRe, `className={\`${nextStatic}${sep}${dynamicTail}\`}`);
  } else if (/\bclassName\s*=/.test(tag)) {
    // Tag uses an unsupported dynamic expression like className={clsx(...)}; never inject a duplicate className!
    return { updated: source, appliedCount: 0 };
  } else {
    const nextVal = applyClassOps('');
    nextTag = tag.replace(new RegExp(`^<${tagName}\\b`), `<${tagName} className="${nextVal}"`);
  }

  if (nextTag === tag) return { updated: source, appliedCount: 0 };
  const updated = source.slice(0, start) + nextTag + source.slice(end);
  return { updated, appliedCount: classOps.length };
}

const LENSP_STANDALONE_KEYFRAMES: Record<string, string> = {
  'lensp-fade-up':
    '@keyframes lensp-fade-up { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }',
  'lensp-blur-in':
    '@keyframes lensp-blur-in { from { opacity: 0; filter: blur(8px); } to { opacity: 1; filter: blur(0); } }',
  'lensp-zoom-in':
    '@keyframes lensp-zoom-in { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }',
  'lensp-float':
    '@keyframes lensp-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }',
  'lensp-pulse-glow':
    '@keyframes lensp-pulse-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.45); } 50% { box-shadow: 0 0 22px 4px rgba(59,130,246,0.35); } }',
};

function collectNeededKeyframes(styleOps: { kebab: string; value: string }[]): string[] {
  const needed: string[] = [];
  for (const op of styleOps) {
    if (op.kebab !== 'animation') continue;
    for (const [kfName, kfCss] of Object.entries(LENSP_STANDALONE_KEYFRAMES)) {
      if (op.value.includes(kfName) && !needed.includes(kfCss)) {
        needed.push(kfCss);
      }
    }
  }
  return needed;
}

const CSS_PROP_KEBAB: Partial<Record<SupportedCssProperty, string>> = {
  color: 'color',
  backgroundColor: 'background-color',
  padding: 'padding',
  gap: 'gap',
  borderRadius: 'border-radius',
  boxShadow: 'box-shadow',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontStyle: 'font-style',
  textAlign: 'text-align',
  width: 'width',
  maxWidth: 'max-width',
  height: 'height',
  display: 'display',
  flexDirection: 'flex-direction',
  justifyContent: 'justify-content',
  alignItems: 'align-items',
  opacity: 'opacity',
  backdropFilter: 'backdrop-filter',
  border: 'border',
  transition: 'transition',
  animation: 'animation',
};

/**
 * Deterministic 0-token HTML inline-style patcher for static HTML files (e.g. index.html on Cloudflare Pages).
 * Locates the target element by text snippet & class signature and cleanly merges style="...".
 */
export function patchHtmlInlineStylesInSource(
  source: string,
  opts: {
    selector?: string;
    tagName: string;
    textSnippet: string;
    existingClasses: string[];
    changes: { property: SupportedCssProperty; cssAfter: string }[];
  },
): { updated: string; appliedCount: number } {
  const { selector = '', tagName, textSnippet, existingClasses, changes } = opts;
  const styleOps = changes
    .map((c) => {
      const kebab = CSS_PROP_KEBAB[c.property];
      return kebab ? { kebab, value: c.cssAfter.trim() } : null;
    })
    .filter((x): x is { kebab: string; value: string } => Boolean(x && x.value));

  if (styleOps.length === 0) return { updated: source, appliedCount: 0 };

  const cleanSnippet = textSnippet.trim().slice(0, 48);
  const tagRe = new RegExp(`<${tagName}\\b[^>]*>`, 'gi');
  let bestMatch: { start: number; end: number; tag: string; score: number } | null = null;
  let m: RegExpExecArray | null;

  while ((m = tagRe.exec(source)) !== null) {
    const tag = m[0];
    const start = m.index;
    const end = start + tag.length;
    let score = 0;

    const clsMatch = tag.match(/\bclass=(?:"([^"]*)"|'([^']*)')/i);
    const tagClasses = (clsMatch?.[1] ?? clsMatch?.[2] ?? '').split(/\s+/).filter(Boolean);
    if (existingClasses.length > 0 && tagClasses.length > 0) {
      score += existingClasses.filter((c) => tagClasses.includes(c)).length * 4;
    }

    if (cleanSnippet.length >= 4) {
      const afterWindow = source.slice(end, end + 300).replace(/\s+/g, ' ');
      const normalizedSnippet = cleanSnippet.replace(/\s+/g, ' ');
      if (afterWindow.includes(normalizedSnippet)) {
        score += 60;
      } else {
        const words = normalizedSnippet.split(/\s+/).filter((w) => w.length >= 3).slice(0, 5);
        const matchedWords = words.filter((w) => afterWindow.includes(w)).length;
        if (matchedWords >= 2) score += matchedWords * 12;
      }
    }

    if (score > (bestMatch?.score ?? 0)) {
      bestMatch = { start, end, tag, score };
    }
  }

  if (!bestMatch || bestMatch.score < 12) {
    // Fallback for JS-rendered / bundled SPAs (e.g. compiled Vite/React index.html):
    // Inject or update a clean <style id="lensp-overrides"> block before </head> using the exact selector.
    const safeSelector = selector.trim();
    if (!safeSelector || /<\/style/i.test(safeSelector)) {
      return { updated: source, appliedCount: 0 };
    }
    const decls = styleOps.map((op) => `${op.kebab}: ${op.value} !important;`).join(' ');
    const ruleLine = `  ${safeSelector} { ${decls} }`;
    const neededKeyframes = collectNeededKeyframes(styleOps);
    const styleBlockRe = /(<style\b[^>]*\bid=["']lensp-overrides["'][^>]*>)([\s\S]*?)(<\/style>)/i;
    const blockMatch = source.match(styleBlockRe);

    if (blockMatch) {
      const escapedSel = safeSelector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const existingRuleRe = new RegExp(`^[ \\t]*${escapedSel}\\s*\\{([^}]*)\\}`, 'm');
      let body = blockMatch[2];
      const existingRule = body.match(existingRuleRe);
      if (existingRule) {
        const merged = new Map<string, string>();
        for (const part of existingRule[1].split(';')) {
          const idx = part.indexOf(':');
          if (idx > 0) {
            merged.set(part.slice(0, idx).trim().toLowerCase(), part.slice(idx + 1).trim());
          }
        }
        for (const op of styleOps) {
          merged.set(op.kebab, `${op.value} !important`);
        }
        const nextDecls = Array.from(merged.entries())
          .map(([k, v]) => `${k}: ${v};`)
          .join(' ');
        body = body.replace(existingRuleRe, `  ${safeSelector} { ${nextDecls} }`);
      } else {
        body = `${body.trimEnd()}\n${ruleLine}\n`;
      }
      for (const kfCss of neededKeyframes) {
        const kfName = kfCss.match(/@keyframes\s+([a-z0-9-]+)/i)?.[1];
        if (kfName && !body.includes(`@keyframes ${kfName}`)) {
          body = `${body.trimEnd()}\n  ${kfCss}\n`;
        }
      }
      if (!body.startsWith('\n')) body = `\n${body}`;
      if (!body.endsWith('\n')) body = `${body}\n`;
      const updated = source.replace(styleBlockRe, `$1${body}$3`);
      return { updated, appliedCount: styleOps.length };
    }

    const kfBlock = neededKeyframes.map((kf) => `  ${kf}`).join('\n');
    const newBlock = `<style id="lensp-overrides">\n${ruleLine}${kfBlock ? `\n${kfBlock}` : ''}\n</style>`;
    if (/<\/head>/i.test(source)) {
      return {
        updated: source.replace(/<\/head>/i, `${newBlock}\n</head>`),
        appliedCount: styleOps.length,
      };
    }
    if (/<\/body>/i.test(source)) {
      return {
        updated: source.replace(/<\/body>/i, `${newBlock}\n</body>`),
        appliedCount: styleOps.length,
      };
    }
    return { updated: `${source}\n${newBlock}\n`, appliedCount: styleOps.length };
  }

  const { start, end, tag } = bestMatch;
  const styleAttrRe = /\bstyle=(?:"([^"]*)"|'([^']*)')/i;
  const styleMatch = tag.match(styleAttrRe);
  const existingDecls = new Map<string, string>();
  if (styleMatch) {
    const rawStyle = styleMatch[1] ?? styleMatch[2] ?? '';
    for (const part of rawStyle.split(';')) {
      const idx = part.indexOf(':');
      if (idx > 0) {
        existingDecls.set(part.slice(0, idx).trim().toLowerCase(), part.slice(idx + 1).trim());
      }
    }
  }
  for (const op of styleOps) {
    existingDecls.set(op.kebab, op.value);
  }
  const mergedStyle = Array.from(existingDecls.entries())
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');

  const nextTag = styleMatch
    ? tag.replace(styleAttrRe, `style="${mergedStyle}"`)
    : tag.replace(new RegExp(`^<${tagName}\\b`, 'i'), `<${tagName} style="${mergedStyle}"`);

  if (nextTag === tag) return { updated: source, appliedCount: 0 };
  return {
    updated: source.slice(0, start) + nextTag + source.slice(end),
    appliedCount: styleOps.length,
  };
}

/**
 * Deterministic 0-token CSS stylesheet patcher for external .css files (e.g. styles.css, globals.css).
 * Matches an existing CSS rule selector (by class name or id) and updates/inserts declarations cleanly.
 */
export function patchCssFileWithSpec(
  source: string,
  opts: {
    selector?: string;
    tagName: string;
    existingClasses: string[];
    changes: { property: SupportedCssProperty; cssAfter: string }[];
  },
): { updated: string; appliedCount: number } {
  const { selector = '', tagName, existingClasses, changes } = opts;
  const styleOps = changes
    .map((c) => {
      const kebab = CSS_PROP_KEBAB[c.property];
      return kebab ? { kebab, value: c.cssAfter.trim() } : null;
    })
    .filter((x): x is { kebab: string; value: string } => Boolean(x && x.value));

  if (styleOps.length === 0) return { updated: source, appliedCount: 0 };

  // Build candidate CSS tokens to score rule selectors against
  const idMatch = selector.match(/#([a-zA-Z0-9_-]+)/);
  const targetId = idMatch ? `#${idMatch[1]}` : null;
  const cleanClasses = existingClasses.filter(
    (c) => c.length >= 2 && !c.startsWith('lensp-') && !c.includes(':') && !c.includes('['),
  );
  if (!targetId && cleanClasses.length === 0) {
    return { updated: source, appliedCount: 0 };
  }

  // Match simple non-nested CSS rule blocks `selector { body }`
  const ruleRe = /([^{}@/][^{}]*?)\{([^{}]*)\}/g;
  let bestRule: { start: number; end: number; header: string; body: string; score: number } | null =
    null;
  let m: RegExpExecArray | null;

  while ((m = ruleRe.exec(source)) !== null) {
    const header = m[1];
    const body = m[2];
    const trimmedHeader = header.trim();
    if (!trimmedHeader || trimmedHeader.startsWith('@') || trimmedHeader.startsWith(':root')) {
      continue;
    }

    let score = 0;
    if (targetId && trimmedHeader.includes(targetId)) {
      score += 20;
    }
    for (const cls of cleanClasses) {
      const clsRe = new RegExp(`\\.${cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zA-Z0-9_-])`);
      if (clsRe.test(trimmedHeader)) {
        score += 12;
      }
    }
    if (score > 0 && new RegExp(`\\b${tagName}\\b`, 'i').test(trimmedHeader)) {
      score += 4;
    }
    // Prefer exact single-selector rules over huge comma-grouped resets
    if (trimmedHeader.includes(',')) {
      score -= 3;
    }

    if (score > (bestRule?.score ?? 0)) {
      bestRule = {
        start: m.index,
        end: m.index + m[0].length,
        header,
        body,
        score,
      };
    }
  }

  if (!bestRule || bestRule.score < 12) {
    return { updated: source, appliedCount: 0 };
  }

  let nextBody = bestRule.body;
  for (const op of styleOps) {
    const propRe = new RegExp(`(^|[;\\n\\r])(\\s*${op.kebab}\\s*:)([^;\\n\\r}]*)(;?)`, 'i');
    if (propRe.test(nextBody)) {
      nextBody = nextBody.replace(propRe, `$1$2 ${op.value};`);
    } else {
      const trimmedEnd = nextBody.trimEnd();
      const needsSemi = trimmedEnd.length > 0 && !trimmedEnd.endsWith(';');
      const indentMatch = nextBody.match(/\n([ \t]+)\S/);
      const indent = indentMatch ? indentMatch[1] : '  ';
      nextBody = `${trimmedEnd}${needsSemi ? ';' : ''}\n${indent}${op.kebab}: ${op.value};\n`;
    }
  }

  const nextRule = `${bestRule.header}{${nextBody}}`;
  if (nextRule === source.slice(bestRule.start, bestRule.end)) {
    return { updated: source, appliedCount: 0 };
  }
  return {
    updated: source.slice(0, bestRule.start) + nextRule + source.slice(bestRule.end),
    appliedCount: styleOps.length,
  };
}

/**
 * Deterministic 0-token text content patcher for JSX/TSX, HTML, and bundled SPA index.html files.
 */
function patchTextContentInSource(
  source: string,
  changes: { property: SupportedCssProperty; cssBefore?: string; cssAfter: string }[],
): { updated: string; appliedCount: number } {
  const textChanges = changes.filter((c) => c.property === 'textContent');
  if (textChanges.length === 0) return { updated: source, appliedCount: 0 };

  let updated = source;
  let appliedCount = 0;

  for (const chg of textChanges) {
    const before = (chg.cssBefore ?? '').trim();
    const after = chg.cssAfter.trim();
    if (!before || before.length < 2 || before === after) continue;

    // 1. Direct literal match (covers plain HTML, JSX, and unescaped JS strings)
    if (updated.includes(before)) {
      updated = updated.replace(before, after);
      appliedCount += 1;
      continue;
    }

    // 2. JSON/JS-escaped string literal match (covers compiled Vite/React bundles)
    const jsonBefore = JSON.stringify(before).slice(1, -1);
    const jsonAfter = JSON.stringify(after).slice(1, -1);
    if (jsonBefore !== before && updated.includes(jsonBefore)) {
      updated = updated.replace(jsonBefore, jsonAfter);
      appliedCount += 1;
      continue;
    }

    // 3. Whitespace-flexible regex match (covers multi-line JSX/HTML text)
    const escapedWords = before
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (escapedWords.length >= 2) {
      const flexRe = new RegExp(escapedWords.join('\\s+'));
      if (flexRe.test(updated)) {
        updated = updated.replace(flexRe, after);
        appliedCount += 1;
      }
    }
  }

  return { updated, appliedCount };
}

/** Compiles LensP pending UI edits + AI previews into a standalone CSS/Text/HTML payload for LensP Live Cloud. */
export function compileEditsToLiveCloudPayload(
  items: {
    selector: string;
    changes: { property: SupportedCssProperty | string; cssAfter: string }[];
  }[],
  aiPreviews: { cssText: string; htmlSnippet: string; targetSelector: string }[] = [],
): {
  css: string;
  texts: { selector: string; text: string }[];
  htmls: { selector: string; html: string }[];
  totalCount: number;
} {
  const cssLines: string[] = [];
  const neededKeyframes: string[] = [];
  const texts: { selector: string; text: string }[] = [];
  const htmls: { selector: string; html: string }[] = [];
  let totalCount = 0;

  for (const item of items) {
    const sel = item.selector.trim();
    if (!sel || /<\/style/i.test(sel)) continue;
    const styleOps: { kebab: string; value: string }[] = [];

    for (const chg of item.changes) {
      if (chg.property === 'textContent') {
        texts.push({ selector: sel, text: chg.cssAfter });
        totalCount += 1;
        continue;
      }
      if (chg.property === 'aiPreview') continue;
      const prop = chg.property as SupportedCssProperty;
      const kebab = CSS_PROP_KEBAB[prop];
      const val = chg.cssAfter.trim();
      if (kebab && val) {
        styleOps.push({ kebab, value: val });
        totalCount += 1;
      }
    }

    if (styleOps.length > 0) {
      const decls = styleOps.map((op) => `${op.kebab}: ${op.value} !important;`).join(' ');
      cssLines.push(`${sel} { ${decls} }`);
      for (const kf of collectNeededKeyframes(styleOps)) {
        if (!neededKeyframes.includes(kf)) neededKeyframes.push(kf);
      }
    }
  }

  for (const ai of aiPreviews) {
    if (ai.cssText.trim()) {
      cssLines.push(ai.cssText.trim());
      totalCount += 1;
    }
    if (ai.htmlSnippet.trim() && ai.targetSelector.trim()) {
      htmls.push({ selector: ai.targetSelector.trim(), html: ai.htmlSnippet.trim() });
      totalCount += 1;
    }
  }

  const css = [...cssLines, ...neededKeyframes].join('\n');
  return { css, texts, htmls, totalCount };
}

/** Injects raw AI-generated CSS rules into <style id="lensp-overrides"> inside an HTML file. */
export function injectRawCssIntoHtmlOverrides(source: string, cssText: string): string {
  const trimmed = cssText.trim();
  if (!trimmed || /<\/style/i.test(trimmed)) return source;

  const styleBlockRe = /(<style\b[^>]*\bid=["']lensp-overrides["'][^>]*>)([\s\S]*?)(<\/style>)/i;
  const blockMatch = source.match(styleBlockRe);
  if (blockMatch) {
    if (blockMatch[2].includes(trimmed)) return source;
    const nextBody = `${blockMatch[2].trimEnd()}\n${trimmed}\n`;
    return source.replace(styleBlockRe, `$1${nextBody}$3`);
  }

  const newBlock = `<style id="lensp-overrides">\n${trimmed}\n</style>`;
  if (/<\/head>/i.test(source)) {
    return source.replace(/<\/head>/i, `${newBlock}\n</head>`);
  }
  if (/<\/body>/i.test(source)) {
    return source.replace(/<\/body>/i, `${newBlock}\n</body>`);
  }
  return `${source}\n${newBlock}\n`;
}

/** Auto-dispatches between text replacement, HTML inline-style (.html), CSS rule (.css), and Tailwind class (.tsx/.jsx) patching. */
export function patchSourceAuto(
  filePath: string,
  source: string,
  opts: {
    selector?: string;
    tagName: string;
    textSnippet: string;
    existingClasses: string[];
    changes: { property: SupportedCssProperty; cssBefore?: string; cssAfter: string }[];
  },
): { updated: string; appliedCount: number } {
  const textPatched = patchTextContentInSource(source, opts.changes);
  const workingSource = textPatched.updated;
  const styleChanges = opts.changes.filter((c) => c.property !== 'textContent');

  if (styleChanges.length === 0) {
    return textPatched;
  }

  const nextOpts = { ...opts, changes: styleChanges };
  const stylePatched = /\.html?$/i.test(filePath)
    ? patchHtmlInlineStylesInSource(workingSource, nextOpts)
    : /\.css$/i.test(filePath)
      ? patchCssFileWithSpec(workingSource, nextOpts)
      : patchTailwindClassesInSource(workingSource, nextOpts);

  return {
    updated: stylePatched.updated,
    appliedCount: textPatched.appliedCount + stylePatched.appliedCount,
  };
}
