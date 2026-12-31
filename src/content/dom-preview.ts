import type { PreviewApplyResult, SupportedCssProperty } from '../types/messages';
import {
  LENSP_EFFECTS_RUNTIME_CSS,
  LENSP_EFFECTS_STYLE_ID,
} from '../utils/effects-presets';

interface SavedInlineProperty {
  inlineValue: string;
  inlinePriority: string;
  computedBefore: string;
  isHoverAttr?: boolean;
  isTextContent?: boolean;
}

const KEBAB_MAP: Record<SupportedCssProperty, string> = {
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
  hoverEffect: 'data-lensp-hover',
  textContent: 'text-content',
};

export class DomPreviewEngine {
  private originals = new Map<HTMLElement, Map<SupportedCssProperty, SavedInlineProperty>>();
  private tempPreviewState: {
    el: HTMLElement;
    prevAnim: string;
    prevAnimPrio: string;
  } | null = null;

  public apply(
    selector: string,
    property: SupportedCssProperty,
    value: string,
    doc: Document = document,
  ): PreviewApplyResult | null {
    const el = this.findElement(selector, doc);
    if (!el) return null;

    const kebab = KEBAB_MAP[property];
    let elMap = this.originals.get(el);
    if (!elMap) {
      elMap = new Map();
      this.originals.set(el, elMap);
    }

    if (property === 'animation' || property === 'hoverEffect') {
      this.ensureEffectsRuntimeStyle(doc);
    }

    if (property === 'textContent') {
      if (!elMap.has(property)) {
        const prevText = el.textContent ?? '';
        elMap.set(property, {
          inlineValue: prevText,
          inlinePriority: '',
          computedBefore: prevText,
          isTextContent: true,
        });
      }
      const original = elMap.get(property)!;
      el.textContent = value;
      return {
        selector,
        property,
        cssBefore: original.computedBefore,
        cssAfter: value,
      };
    }

    if (property === 'hoverEffect') {
      if (!elMap.has(property)) {
        const prevAttr = el.getAttribute('data-lensp-hover') ?? '';
        elMap.set(property, {
          inlineValue: prevAttr,
          inlinePriority: '',
          computedBefore: prevAttr || 'none',
          isHoverAttr: true,
        });
      }
      const original = elMap.get(property)!;
      if (!value || value === 'none') {
        el.removeAttribute('data-lensp-hover');
      } else {
        el.setAttribute('data-lensp-hover', value);
      }
      return {
        selector,
        property,
        cssBefore: original.computedBefore,
        cssAfter: value || 'none',
      };
    }

    if (!elMap.has(property)) {
      const computedBefore =
        (doc.defaultView?.getComputedStyle(el) as unknown as Record<string, string>)?.[property] ??
        '';
      elMap.set(property, {
        inlineValue: el.style.getPropertyValue(kebab),
        inlinePriority: el.style.getPropertyPriority(kebab),
        computedBefore,
      });
    }

    const original = elMap.get(property)!;
    if (property === 'animation') {
      // Force restart so entrance animations replay immediately when chosen
      el.style.setProperty('animation', 'none', 'important');
      void el.offsetWidth;
    }
    el.style.setProperty(kebab, value, 'important');
    if (property === 'backdropFilter') {
      el.style.setProperty('-webkit-backdrop-filter', value, 'important');
    }
    const cssAfter =
      property === 'animation'
        ? value
        : ((doc.defaultView?.getComputedStyle(el) as unknown as Record<string, string>)?.[
            property
          ] ?? value);

    return {
      selector,
      property,
      cssBefore: original.computedBefore,
      cssAfter,
    };
  }

  public startTemporaryPreview(
    selector: string,
    preview: {
      previewKind: 'glass' | 'hover-lift' | 'hover-scale' | 'hover-glow' | 'hover-shimmer' | 'motion';
      previewAnimation?: string;
    },
    doc: Document = document,
  ): void {
    this.clearTemporaryPreview();
    const el = this.findElement(selector, doc);
    if (!el) return;
    this.ensureEffectsRuntimeStyle(doc);

    this.tempPreviewState = {
      el,
      prevAnim: el.style.getPropertyValue('animation'),
      prevAnimPrio: el.style.getPropertyPriority('animation'),
    };

    if (preview.previewKind === 'motion' && preview.previewAnimation) {
      el.style.setProperty('animation', 'none', 'important');
      void el.offsetWidth;
      el.style.setProperty('animation', preview.previewAnimation, 'important');
    } else {
      el.setAttribute('data-lensp-preview', preview.previewKind);
    }
  }

  public clearTemporaryPreview(): void {
    if (!this.tempPreviewState) return;
    const { el, prevAnim, prevAnimPrio } = this.tempPreviewState;
    el.removeAttribute('data-lensp-preview');
    if (prevAnim) {
      el.style.setProperty('animation', prevAnim, prevAnimPrio);
    } else {
      el.style.removeProperty('animation');
    }
    this.tempPreviewState = null;
  }

  public replayAnimation(selector: string, doc: Document = document): boolean {
    const el = this.findElement(selector, doc);
    if (!el) return false;
    const current = el.style.getPropertyValue('animation');
    if (!current || current === 'none') return false;
    this.ensureEffectsRuntimeStyle(doc);
    el.style.setProperty('animation', 'none', 'important');
    void el.offsetWidth;
    el.style.setProperty('animation', current, 'important');
    return true;
  }

  private ensureEffectsRuntimeStyle(doc: Document): void {
    if (doc.getElementById(LENSP_EFFECTS_STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = LENSP_EFFECTS_STYLE_ID;
    style.textContent = LENSP_EFFECTS_RUNTIME_CSS;
    (doc.head || doc.documentElement).appendChild(style);
  }

  public revert(
    selector: string,
    property?: SupportedCssProperty,
    doc: Document = document,
  ): boolean {
    const el = this.findElement(selector, doc);
    if (!el) return false;

    const elMap = this.originals.get(el);
    if (!elMap) return false;

    if (property) {
      const saved = elMap.get(property);
      if (!saved) return false;
      this.restoreProperty(el, property, saved);
      elMap.delete(property);
      if (elMap.size === 0) {
        this.originals.delete(el);
      }
      return true;
    }

    elMap.forEach((saved, prop) => {
      this.restoreProperty(el, prop, saved);
    });
    this.originals.delete(el);
    return true;
  }

  public resetAll(): number {
    let count = 0;
    this.originals.forEach((elMap, el) => {
      elMap.forEach((saved, prop) => {
        this.restoreProperty(el, prop, saved);
      });
      count += 1;
    });
    this.originals.clear();
    return count;
  }

  private restoreProperty(
    el: HTMLElement,
    property: SupportedCssProperty,
    saved: SavedInlineProperty,
  ): void {
    if (saved.isTextContent || property === 'textContent') {
      el.textContent = saved.inlineValue;
      return;
    }
    if (saved.isHoverAttr || property === 'hoverEffect') {
      if (saved.inlineValue) {
        el.setAttribute('data-lensp-hover', saved.inlineValue);
      } else {
        el.removeAttribute('data-lensp-hover');
      }
      return;
    }
    const kebab = KEBAB_MAP[property];
    if (saved.inlineValue) {
      el.style.setProperty(kebab, saved.inlineValue, saved.inlinePriority);
      if (property === 'backdropFilter') {
        el.style.setProperty('-webkit-backdrop-filter', saved.inlineValue, saved.inlinePriority);
      }
    } else {
      el.style.setProperty(kebab, '');
      el.style.removeProperty(kebab);
      if (property === 'backdropFilter') {
        el.style.setProperty('-webkit-backdrop-filter', '');
        el.style.removeProperty('-webkit-backdrop-filter');
      }
    }
  }

  private findElement(selector: string, doc: Document): HTMLElement | null {
    try {
      const el = doc.querySelector(selector);
      return el instanceof HTMLElement ? el : null;
    } catch {
      return null;
    }
  }
}
