import type { BreadcrumbItem } from '../types/messages';

const IGNORED_CLASS_PATTERNS = [
  /[:[\]/!]/, // Tailwind variant/arbitrary classes like hover:bg-blue-500, w-[120px]
  /^(js-|is-|has-|active|focus|hover|open|selected)/i,
  /^(css|sc|emotion|styled|jsx)-[a-z0-9_-]{4,}$/i,
  /^[a-z0-9]{10,}$/i, // Likely hashed CSS module token
];

const RANDOM_ID_PATTERN = /^(:r[0-9a-z]+:|react-|radix-|headlessui-|mui-|[a-f0-9-]{16,}|\d+)$/i;

function escapeCssIdent(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/([^\w-])/g, '\\$1');
}

function escapeAttrValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function getSemanticClasses(el: Element): string[] {
  const raw = Array.from(el.classList);
  const filtered = raw.filter(
    (cls) =>
      cls.length >= 2 &&
      cls.length <= 36 &&
      !IGNORED_CLASS_PATTERNS.some((pattern) => pattern.test(cls)),
  );
  return filtered.slice(0, 2);
}

function isUniqueSelector(doc: Document, selector: string): boolean {
  try {
    return doc.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

function getNthOfTypeSuffix(el: Element): string {
  const parent = el.parentElement;
  if (!parent) return '';
  const siblingsSameTag = Array.from(parent.children).filter(
    (child) => child.tagName === el.tagName,
  );
  if (siblingsSameTag.length <= 1) return '';
  const index = siblingsSameTag.indexOf(el) + 1;
  return `:nth-of-type(${index})`;
}

function formatSegment(el: Element, includeNth: boolean): string {
  const tag = el.tagName.toLowerCase();
  const classes = getSemanticClasses(el);
  const classPart = classes.map((c) => `.${escapeCssIdent(c)}`).join('');
  const nthPart = includeNth ? getNthOfTypeSuffix(el) : '';
  return `${tag}${classPart}${nthPart}`;
}

export function generateStableSelector(el: Element): string {
  const doc = el.ownerDocument;

  // 1. Prefer explicit test attributes if unique
  for (const attr of ['data-testid', 'data-cy', 'data-test']) {
    const val = el.getAttribute(attr)?.trim();
    if (val) {
      const candidate = `[${attr}="${escapeAttrValue(val)}"]`;
      if (isUniqueSelector(doc, candidate)) {
        return candidate;
      }
    }
  }

  // 2. Prefer stable, non-generated ID if unique
  const id = el.id?.trim();
  if (id && !RANDOM_ID_PATTERN.test(id)) {
    const candidate = `#${escapeCssIdent(id)}`;
    if (isUniqueSelector(doc, candidate)) {
      return candidate;
    }
  }

  // 3. Build concise ancestor path (stop as soon as unique)
  const segments: string[] = [];
  let current: Element | null = el;
  let depth = 0;
  const maxDepth = 5;

  while (current && current.tagName.toLowerCase() !== 'html' && depth < maxDepth) {
    const currentId = current.id?.trim();
    if (depth > 0 && currentId && !RANDOM_ID_PATTERN.test(currentId)) {
      const anchor = `#${escapeCssIdent(currentId)}`;
      const candidate = [anchor, ...segments].join(' > ');
      if (isUniqueSelector(doc, candidate)) {
        return candidate;
      }
    }

    const withoutNth = formatSegment(current, false);
    const candidateWithoutNth = [withoutNth, ...segments].join(' > ');
    if (isUniqueSelector(doc, candidateWithoutNth)) {
      return candidateWithoutNth;
    }

    const withNth = formatSegment(current, true);
    const candidateWithNth = [withNth, ...segments].join(' > ');
    if (isUniqueSelector(doc, candidateWithNth)) {
      return candidateWithNth;
    }

    segments.unshift(withNth);
    if (current.tagName.toLowerCase() === 'body') {
      break;
    }
    current = current.parentElement;
    depth += 1;
  }

  return segments.join(' > ') || el.tagName.toLowerCase();
}

export function extractTextSnippet(el: Element, maxLen = 64): string {
  const visibleText =
    el instanceof HTMLElement && typeof el.innerText === 'string' && el.innerText.trim().length > 0
      ? el.innerText
      : el.textContent || '';
  const raw =
    el.getAttribute('aria-label') ||
    el.getAttribute('alt') ||
    el.getAttribute('placeholder') ||
    visibleText;
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1)}…`;
}

import { tGlobal } from './i18n';

export function buildFriendlyLabel(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role')?.toLowerCase();

  let kind = `<${tag}>`;
  if (tag === 'button' || role === 'button') kind = tGlobal('elButton');
  else if (tag === 'a' || role === 'link') kind = tGlobal('elLink');
  else if (/^h[1-6]$/.test(tag)) kind = tGlobal('elHeading');
  else if (tag === 'img') kind = tGlobal('elImage');
  else if (tag === 'svg' || tag === 'path') kind = tGlobal('elIcon');
  else if (tag === 'input' || tag === 'textarea' || tag === 'select') kind = tGlobal('elInput');
  else if (tag === 'nav') kind = tGlobal('elNav');
  else if (tag === 'header') kind = tGlobal('elHeader');
  else if (tag === 'footer') kind = tGlobal('elFooter');
  else if (tag === 'main' || tag === 'section' || tag === 'article') kind = tGlobal('elSection');
  else if (tag === 'p' || tag === 'span' || tag === 'label') kind = tGlobal('elText');
  else if (tag === 'li') kind = tGlobal('elListItem');
  else if (tag === 'ul' || tag === 'ol') kind = tGlobal('elList');

  const snippet = extractTextSnippet(el, 32);
  if (snippet) {
    return `${kind} '${snippet}'`;
  }

  const firstClass = getSemanticClasses(el)[0];
  if (firstClass) {
    return `${kind} (.${firstClass})`;
  }

  return `${kind} (${tag})`;
}

export function formatBreadcrumbLabel(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const id = el.id?.trim();
  if (id && !RANDOM_ID_PATTERN.test(id)) {
    return `${tag}#${id}`;
  }
  const firstClass = getSemanticClasses(el)[0];
  if (firstClass) {
    return `${tag}.${firstClass}`;
  }
  return tag;
}

export function buildBreadcrumbChain(el: Element, maxItems = 5): BreadcrumbItem[] {
  const chain: BreadcrumbItem[] = [];
  let current: Element | null = el;
  let depthFromTarget = 0;

  while (current && depthFromTarget < maxItems) {
    const tag = current.tagName.toLowerCase();
    if (tag === 'html') break;

    chain.unshift({
      depthFromTarget,
      tagName: tag,
      displayLabel: formatBreadcrumbLabel(current),
      selector: generateStableSelector(current),
    });

    if (tag === 'body') break;
    current = current.parentElement;
    depthFromTarget += 1;
  }

  return chain;
}
