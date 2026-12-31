export interface AiCodeBlock {
  lang: string;
  code: string;
}

export interface AiLivePreviewHandle {
  id: string;
  targetSelector: string;
  cssText: string;
  htmlSnippet: string;
  beforeInnerHTML: string;
  afterInnerHTML: string;
  revert: () => void;
  reapply: () => void;
}

/** Extracts fenced ```css / ```html code blocks from an AI markdown reply. */
export function extractCodeBlocksFromMarkdown(markdown: string): AiCodeBlock[] {
  const blocks: AiCodeBlock[] = [];
  const re = /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown)) !== null) {
    const lang = (m[1] || '').trim().toLowerCase();
    const code = (m[2] || '').trim();
    if (code) {
      blocks.push({ lang, code });
    }
  }
  return blocks;
}

/** Sanitizes an AI-generated HTML snippet by stripping executable tags and inline event handlers. */
export function sanitizeHtmlToFragment(rawHtml: string, doc: Document = document): DocumentFragment {
  const tpl = doc.createElement('template');
  tpl.innerHTML = rawHtml;
  const frag = tpl.content;

  const forbidden = frag.querySelectorAll('script, iframe, object, embed, link, meta, base');
  forbidden.forEach((node) => node.remove());

  const allEls = frag.querySelectorAll('*');
  allEls.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || val.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  });

  return frag;
}

/**
 * Applies AI-returned CSS and/or HTML blocks directly onto the live page DOM for instant preview,
 * returning a reversible handle for Ctrl+Z Undo / Ctrl+Y Redo and Publish Live.
 */
export function applyAiLivePreview(opts: {
  id: string;
  cssBlocks: string[];
  htmlBlocks: string[];
  targetSelector?: string;
  doc?: Document;
}): AiLivePreviewHandle | null {
  const doc = opts.doc ?? document;
  const cssText = opts.cssBlocks.map((s) => s.trim()).filter(Boolean).join('\n\n');
  const rawHtmlSnippet = opts.htmlBlocks.map((s) => s.trim()).filter(Boolean).join('\n');

  // Verify sanitized HTML actually contains visible elements or text (skip <script>-only snippets!)
  let htmlSnippet = '';
  if (rawHtmlSnippet) {
    const checkFrag = sanitizeHtmlToFragment(rawHtmlSnippet, doc);
    const hasVisibleDom =
      checkFrag.children.length > 0 || (checkFrag.textContent ?? '').trim().length > 0;
    if (hasVisibleDom) {
      htmlSnippet = rawHtmlSnippet;
    }
  }
  if (!cssText && !htmlSnippet) return null;

  let targetEl: HTMLElement | null = null;
  if (opts.targetSelector) {
    try {
      const found = doc.querySelector(opts.targetSelector);
      if (found instanceof HTMLElement) targetEl = found;
    } catch {
      targetEl = null;
    }
  }
  // If only HTML was provided but no target element exists on the page, don't enqueue a no-op entry
  if (!cssText && !targetEl) return null;

  const beforeInnerHTML = targetEl ? targetEl.innerHTML : '';
  const insertedNodes: Node[] = [];
  let didReplaceInner = false;
  let afterInnerHTML = beforeInnerHTML;

  const applyNow = () => {
    // 1. Inject or update <style data-lensp-ai-preview="...">
    if (cssText) {
      let styleEl = doc.querySelector(
        `style[data-lensp-ai-preview="${opts.id}"]`,
      ) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.setAttribute('data-lensp-ai-preview', opts.id);
        (doc.head || doc.documentElement).appendChild(styleEl);
      }
      styleEl.textContent = cssText;
    }

    // 2. Apply HTML snippet onto the selected target element (if available)
    if (htmlSnippet && targetEl) {
      const frag = sanitizeHtmlToFragment(htmlSnippet, doc);
      const elementChildren = Array.from(frag.children);
      const targetText = (targetEl.textContent ?? '').trim().slice(0, 32);
      const snippetText = (frag.textContent ?? '').trim();

      if (
        elementChildren.length === 1 &&
        elementChildren[0].tagName.toLowerCase() === targetEl.tagName.toLowerCase()
      ) {
        // AI returned a full replacement of the same element (e.g. <a ...>Title <span class="badge">Featured</span></a>)
        didReplaceInner = true;
        targetEl.innerHTML = elementChildren[0].innerHTML;
        afterInnerHTML = targetEl.innerHTML;
      } else if (
        elementChildren.length === 1 &&
        targetText.length >= 4 &&
        snippetText.includes(targetText)
      ) {
        // AI returned a wrapper containing the original text + new badge/element
        didReplaceInner = true;
        targetEl.innerHTML = elementChildren[0].innerHTML;
        afterInnerHTML = targetEl.innerHTML;
      } else {
        // AI returned an additive snippet (e.g. <span class="featured-badge">Featured</span>)
        const nodesToInsert = Array.from(frag.childNodes).filter(
          (n) => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? '').trim().length > 0,
        );
        const isVoidLike = ['img', 'input', 'br', 'hr'].includes(targetEl.tagName.toLowerCase());
        for (const node of nodesToInsert) {
          if (isVoidLike && targetEl.parentNode) {
            targetEl.parentNode.insertBefore(node, targetEl.nextSibling);
          } else {
            targetEl.appendChild(node);
          }
          insertedNodes.push(node);
        }
        afterInnerHTML = targetEl.innerHTML;
      }
    }
  };

  const revert = () => {
    const styleEl = doc.querySelector(`style[data-lensp-ai-preview="${opts.id}"]`);
    if (styleEl) styleEl.remove();

    if (targetEl) {
      if (didReplaceInner) {
        targetEl.innerHTML = beforeInnerHTML;
      } else {
        for (const node of insertedNodes) {
          if (node.parentNode) {
            node.parentNode.removeChild(node);
          }
        }
        insertedNodes.length = 0;
      }
    }
  };

  applyNow();

  return {
    id: opts.id,
    targetSelector: opts.targetSelector ?? '',
    cssText,
    htmlSnippet,
    beforeInnerHTML,
    afterInnerHTML,
    revert,
    reapply: () => {
      insertedNodes.length = 0;
      applyNow();
    },
  };
}
