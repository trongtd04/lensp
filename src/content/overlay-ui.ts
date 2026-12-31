import type { BreadcrumbItem } from '../types/messages';

const OVERLAY_STYLES = `
  :host {
    all: initial;
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2147483640;
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .vucc-box {
    position: fixed;
    box-sizing: border-box;
    pointer-events: none;
    display: none;
    border-radius: 6px;
    will-change: top, left, width, height;
  }

  .vucc-hover-box {
    border: 1.5px dashed #4f8cff;
    background: rgba(79, 140, 255, 0.12);
  }

  .vucc-hover-tag {
    position: fixed;
    display: none;
    pointer-events: none;
    background: rgba(19, 21, 26, 0.95);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    color: #f3f4f6;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    padding: 3px 8px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  }

  .vucc-selected-box {
    border: 2px solid #4f8cff;
    background: rgba(79, 140, 255, 0.09);
    box-shadow: 0 0 0 1px rgba(19, 21, 26, 0.8), 0 8px 24px rgba(79, 140, 255, 0.22);
  }

  .vucc-resize-handle {
    position: absolute;
    pointer-events: auto;
    background: #ffffff;
    border: 1.5px solid #3b82f6;
    border-radius: 999px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
    transition: transform 90ms ease, background 90ms ease;
    z-index: 2;
  }

  .vucc-resize-handle:hover {
    background: #3b82f6;
    transform: scale(1.18);
  }

  .vucc-resize-handle[data-edge="e"] {
    top: 50%;
    right: -5px;
    width: 8px;
    height: 24px;
    margin-top: -12px;
    cursor: ew-resize;
  }

  .vucc-resize-handle[data-edge="w"] {
    top: 50%;
    left: -5px;
    width: 8px;
    height: 24px;
    margin-top: -12px;
    cursor: ew-resize;
  }

  .vucc-resize-handle[data-edge="s"] {
    left: 50%;
    bottom: -5px;
    width: 24px;
    height: 8px;
    margin-left: -12px;
    cursor: ns-resize;
  }

  .vucc-resize-badge {
    position: fixed;
    display: none;
    pointer-events: none;
    background: #2563eb;
    color: #ffffff;
    border-radius: 6px;
    padding: 3px 8px;
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
    z-index: 2147483645;
  }

  .vucc-guide-line-v {
    position: fixed;
    pointer-events: none;
    width: 1px;
    background: #f43f5e;
    box-shadow: 0 0 6px rgba(244, 63, 94, 0.55);
    z-index: 2147483643;
  }

  .vucc-guide-line-h {
    position: fixed;
    pointer-events: none;
    height: 1px;
    background: #f43f5e;
    box-shadow: 0 0 6px rgba(244, 63, 94, 0.55);
    z-index: 2147483643;
  }

  .vucc-guide-ruler-w {
    position: fixed;
    pointer-events: none;
    height: 1px;
    background: #f43f5e;
    z-index: 2147483644;
  }

  .vucc-guide-ruler-w::before,
  .vucc-guide-ruler-w::after {
    content: "";
    position: absolute;
    top: -4px;
    width: 1px;
    height: 9px;
    background: #f43f5e;
  }

  .vucc-guide-ruler-w::before { left: 0; }
  .vucc-guide-ruler-w::after { right: 0; }

  .vucc-guide-ruler-h {
    position: fixed;
    pointer-events: none;
    width: 1px;
    background: #f43f5e;
    z-index: 2147483644;
  }

  .vucc-guide-ruler-h::before,
  .vucc-guide-ruler-h::after {
    content: "";
    position: absolute;
    left: -4px;
    width: 9px;
    height: 1px;
    background: #f43f5e;
  }

  .vucc-guide-ruler-h::before { top: 0; }
  .vucc-guide-ruler-h::after { bottom: 0; }

  .vucc-guide-pill {
    position: fixed;
    pointer-events: none;
    transform: translate(-50%, -50%);
    background: #f43f5e;
    color: #ffffff;
    border-radius: 4px;
    padding: 1px 5px;
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 10px;
    font-weight: 700;
    line-height: 1.35;
    white-space: nowrap;
    box-shadow: 0 2px 8px rgba(244, 63, 94, 0.45);
    z-index: 2147483644;
  }

  .vucc-selected-secondary {
    border: 1.5px solid rgba(79, 140, 255, 0.8);
    background: rgba(79, 140, 255, 0.06);
  }

  .vucc-marquee-box {
    position: fixed;
    display: none;
    box-sizing: border-box;
    pointer-events: none;
    border: 1.5px solid #4f8cff;
    background: rgba(79, 140, 255, 0.14);
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }

  .vucc-breadcrumb {
    position: fixed;
    top: 0;
    left: 0;
    display: none;
    pointer-events: auto;
    align-items: center;
    gap: 4px;
    max-width: min(calc(100vw - 384px), 520px);
    overflow: hidden;
    will-change: transform;
    padding: 4px 6px;
    border-radius: 999px;
    background: rgba(18, 18, 20, 0.96);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    color: #f4f4f5;
    font-size: 11px;
    line-height: 1.2;
  }

  .vucc-breadcrumb::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }

  .vucc-crumb-btn {
    all: unset;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 999px;
    color: #9ca3af;
    white-space: nowrap;
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    font-weight: 500;
  }

  .vucc-crumb-btn:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #f3f4f6;
  }

  .vucc-crumb-btn[data-active="true"] {
    background: #4f8cff;
    color: #0b0d11;
    font-weight: 700;
  }

  .vucc-crumb-sep {
    color: #4b5563;
    user-select: none;
    padding: 0 1px;
  }

  .vucc-close-btn {
    all: unset;
    cursor: pointer;
    margin-left: 2px;
    width: 22px;
    height: 22px;
    display: inline-grid;
    place-items: center;
    border-radius: 999px;
    color: #9ca3af;
    font-size: 12px;
    font-weight: 600;
  }

  .vucc-close-btn:hover {
    background: rgba(248, 113, 113, 0.16);
    color: #f87171;
  }
`;

export type ResizeEdge = 'e' | 'w' | 's';

export type AlignmentGuide =
  | {
      kind: 'line';
      orientation: 'v' | 'h';
      pos: number;
      start: number;
      end: number;
      label?: string;
    }
  | {
      kind: 'ruler';
      orientation: 'w' | 'h';
      left: number;
      top: number;
      length: number;
      label: string;
    };

export interface OverlayCallbacks {
  onSelectAncestor: (depthFromTarget: number) => void;
  onClearSelection: () => void;
  onStartResize?: (edge: ResizeEdge, event: MouseEvent) => void;
}

export class PickerOverlayUI {
  private host: HTMLDivElement;
  private shadow: ShadowRoot;
  private hoverBox: HTMLDivElement;
  private hoverTag: HTMLDivElement;
  private resizeBadge: HTMLDivElement;
  private selectedLayer: HTMLDivElement;
  private guidesLayer: HTMLDivElement;
  private selectedBoxes: HTMLDivElement[] = [];
  private marqueeBox: HTMLDivElement;
  private breadcrumbBar: HTMLDivElement;
  private callbacks: OverlayCallbacks;
  private leftSafeMargin = 8;

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;

    this.host = document.createElement('div');
    this.host.id = 'vucc-overlay-root';
    this.host.setAttribute('data-vucc-host', 'true');

    this.shadow = this.host.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = OVERLAY_STYLES;

    this.hoverBox = document.createElement('div');
    this.hoverBox.className = 'vucc-box vucc-hover-box';

    this.hoverTag = document.createElement('div');
    this.hoverTag.className = 'vucc-hover-tag';

    this.resizeBadge = document.createElement('div');
    this.resizeBadge.className = 'vucc-resize-badge';

    this.selectedLayer = document.createElement('div');
    this.guidesLayer = document.createElement('div');

    this.marqueeBox = document.createElement('div');
    this.marqueeBox.className = 'vucc-marquee-box';

    this.breadcrumbBar = document.createElement('div');
    this.breadcrumbBar.className = 'vucc-breadcrumb';

    this.shadow.append(
      styleEl,
      this.hoverBox,
      this.hoverTag,
      this.selectedLayer,
      this.guidesLayer,
      this.marqueeBox,
      this.breadcrumbBar,
      this.resizeBadge,
    );

    document.documentElement.appendChild(this.host);
  }

  public isOwnEvent(event: Event): boolean {
    const target = event.target;
    if (target instanceof Element && this.isOwnElement(target)) {
      return true;
    }
    const path = event.composedPath();
    return path.some(
      (node) =>
        node === this.host ||
        (node instanceof Element &&
          (node.id === 'lensp-floating-ui-root' ||
            node.id === 'vucc-overlay-root' ||
            node.hasAttribute('data-vucc-host') ||
            node.hasAttribute('data-lensp-ui'))),
    );
  }

  public isOwnElement(el: Element | null): boolean {
    if (!el) return false;
    return (
      el === this.host ||
      el.id === 'lensp-floating-ui-root' ||
      el.id === 'vucc-overlay-root' ||
      el.hasAttribute('data-vucc-host') ||
      el.hasAttribute('data-lensp-ui') ||
      this.host.contains(el) ||
      Boolean(el.closest?.('[data-vucc-host="true"], [data-lensp-ui="true"]'))
    );
  }

  public showHover(el: Element, label: string): void {
    const rect = el.getBoundingClientRect();
    this.applyRect(this.hoverBox, rect);
    this.hoverBox.style.display = 'block';

    this.hoverTag.textContent = `${label} · ${Math.round(rect.width)}×${Math.round(rect.height)}`;
    this.hoverTag.style.display = 'block';

    const tagTop = rect.top > 30 ? rect.top - 26 : rect.bottom + 6;
    const tagLeft = Math.max(6, Math.min(rect.left, window.innerWidth - 220));
    this.hoverTag.style.top = `${tagTop}px`;
    this.hoverTag.style.left = `${tagLeft}px`;
  }

  public hideHover(): void {
    this.hoverBox.style.display = 'none';
    this.hoverTag.style.display = 'none';
  }

  public showMarquee(x1: number, y1: number, x2: number, y2: number): void {
    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(y2 - y1);

    this.marqueeBox.style.left = `${left}px`;
    this.marqueeBox.style.top = `${top}px`;
    this.marqueeBox.style.width = `${width}px`;
    this.marqueeBox.style.height = `${height}px`;
    this.marqueeBox.style.display = 'block';
  }

  public hideMarquee(): void {
    this.marqueeBox.style.display = 'none';
  }

  public showSelectedList(
    elements: Element[],
    activeIndex: number,
    breadcrumbs: BreadcrumbItem[],
  ): void {
    this.selectedLayer.replaceChildren();
    this.selectedBoxes = [];

    elements.forEach((el, idx) => {
      const box = document.createElement('div');
      box.className =
        idx === activeIndex ? 'vucc-box vucc-selected-box' : 'vucc-box vucc-selected-secondary';
      this.applyRect(box, el.getBoundingClientRect());
      box.style.display = 'block';

      if (idx === activeIndex) {
        (['e', 'w', 's'] as ResizeEdge[]).forEach((edge) => {
          const handle = document.createElement('div');
          handle.className = 'vucc-resize-handle';
          handle.setAttribute('data-edge', edge);
          handle.title =
            edge === 's'
              ? 'Drag to resize height (hold Alt for freeform)'
              : 'Drag to resize width (snaps to Tailwind · hold Alt for freeform)';
          handle.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            this.callbacks.onStartResize?.(edge, e);
          });
          box.appendChild(handle);
        });
      }

      this.selectedLayer.appendChild(box);
      this.selectedBoxes.push(box);
    });

    const activeEl = elements[activeIndex] ?? elements[0];
    if (activeEl) {
      this.renderBreadcrumbs(breadcrumbs);
      this.positionBreadcrumbBar(activeEl.getBoundingClientRect());
    } else {
      this.breadcrumbBar.style.display = 'none';
    }
  }

  public updateSelectedPositions(elements: Element[], activeIndex: number): void {
    if (this.selectedBoxes.length === 0) return;
    elements.forEach((el, idx) => {
      const box = this.selectedBoxes[idx];
      if (box) {
        this.applyRect(box, el.getBoundingClientRect());
      }
    });
    const activeEl = elements[activeIndex] ?? elements[0];
    if (activeEl) {
      this.positionBreadcrumbBar(activeEl.getBoundingClientRect());
    }
  }

  public setLeftSafeMargin(px: number): void {
    this.leftSafeMargin = Math.max(8, px);
  }

  public showResizeBadge(text: string, x: number, y: number): void {
    this.resizeBadge.textContent = text;
    this.resizeBadge.style.display = 'block';
    this.resizeBadge.style.left = `${Math.min(window.innerWidth - 180, Math.max(8, x + 14))}px`;
    this.resizeBadge.style.top = `${Math.max(8, y - 30)}px`;
  }

  public hideResizeBadge(): void {
    this.resizeBadge.style.display = 'none';
  }

  public showAlignmentGuides(guides: AlignmentGuide[]): void {
    this.guidesLayer.replaceChildren();
    for (const g of guides) {
      if (g.kind === 'line') {
        const line = document.createElement('div');
        if (g.orientation === 'v') {
          line.className = 'vucc-guide-line-v';
          line.style.left = `${Math.round(g.pos)}px`;
          line.style.top = `${Math.round(Math.min(g.start, g.end))}px`;
          line.style.height = `${Math.max(4, Math.round(Math.abs(g.end - g.start)))}px`;
        } else {
          line.className = 'vucc-guide-line-h';
          line.style.top = `${Math.round(g.pos)}px`;
          line.style.left = `${Math.round(Math.min(g.start, g.end))}px`;
          line.style.width = `${Math.max(4, Math.round(Math.abs(g.end - g.start)))}px`;
        }
        this.guidesLayer.appendChild(line);

        if (g.label) {
          const pill = document.createElement('div');
          pill.className = 'vucc-guide-pill';
          pill.textContent = g.label;
          if (g.orientation === 'v') {
            pill.style.left = `${Math.round(g.pos)}px`;
            pill.style.top = `${Math.round((g.start + g.end) / 2)}px`;
          } else {
            pill.style.left = `${Math.round((g.start + g.end) / 2)}px`;
            pill.style.top = `${Math.round(g.pos)}px`;
          }
          this.guidesLayer.appendChild(pill);
        }
      } else {
        const ruler = document.createElement('div');
        if (g.orientation === 'w') {
          ruler.className = 'vucc-guide-ruler-w';
          ruler.style.left = `${Math.round(g.left)}px`;
          ruler.style.top = `${Math.round(g.top)}px`;
          ruler.style.width = `${Math.max(4, Math.round(g.length))}px`;
          this.guidesLayer.appendChild(ruler);

          const pill = document.createElement('div');
          pill.className = 'vucc-guide-pill';
          pill.textContent = g.label;
          pill.style.left = `${Math.round(g.left + g.length / 2)}px`;
          pill.style.top = `${Math.round(g.top)}px`;
          this.guidesLayer.appendChild(pill);
        } else {
          ruler.className = 'vucc-guide-ruler-h';
          ruler.style.left = `${Math.round(g.left)}px`;
          ruler.style.top = `${Math.round(g.top)}px`;
          ruler.style.height = `${Math.max(4, Math.round(g.length))}px`;
          this.guidesLayer.appendChild(ruler);

          const pill = document.createElement('div');
          pill.className = 'vucc-guide-pill';
          pill.textContent = g.label;
          pill.style.left = `${Math.round(g.left)}px`;
          pill.style.top = `${Math.round(g.top + g.length / 2)}px`;
          this.guidesLayer.appendChild(pill);
        }
      }
    }
  }

  public hideAlignmentGuides(): void {
    this.guidesLayer.replaceChildren();
  }

  public hideSelected(): void {
    this.selectedLayer.replaceChildren();
    this.guidesLayer.replaceChildren();
    this.selectedBoxes = [];
    this.breadcrumbBar.style.display = 'none';
    this.resizeBadge.style.display = 'none';
  }

  public destroy(): void {
    this.host.remove();
  }

  private applyRect(box: HTMLDivElement, rect: DOMRect): void {
    box.style.top = `${rect.top}px`;
    box.style.left = `${rect.left}px`;
    box.style.width = `${Math.max(0, rect.width)}px`;
    box.style.height = `${Math.max(0, rect.height)}px`;
  }

  private renderBreadcrumbs(breadcrumbs: BreadcrumbItem[]): void {
    this.breadcrumbBar.replaceChildren();

    const trail = document.createElement('div');
    trail.style.display = 'flex';
    trail.style.alignItems = 'center';
    trail.style.gap = '2px';
    trail.style.minWidth = '0';
    trail.style.overflowX = 'auto';
    trail.style.scrollbarWidth = 'none';

    breadcrumbs.forEach((crumb, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'vucc-crumb-sep';
        sep.textContent = '›';
        trail.appendChild(sep);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vucc-crumb-btn';
      btn.textContent = crumb.displayLabel;
      btn.title = crumb.selector;
      if (crumb.depthFromTarget === 0) {
        btn.setAttribute('data-active', 'true');
      }
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onSelectAncestor(crumb.depthFromTarget);
      });

      trail.appendChild(btn);
    });

    this.breadcrumbBar.appendChild(trail);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'vucc-close-btn';
    closeBtn.style.flexShrink = '0';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Deselect element';
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onClearSelection();
    });
    this.breadcrumbBar.appendChild(closeBtn);
  }

  private positionBreadcrumbBar(rect: DOMRect): void {
    this.breadcrumbBar.style.display = 'flex';
    const barHeight = this.breadcrumbBar.offsetHeight || 34;
    const barWidth = this.breadcrumbBar.offsetWidth || 260;

    // Reserve space for left ChatDrawer, right 336px LensP Inspector, and bottom floating Prompt Composer
    const safeLeftEdge = this.leftSafeMargin;
    const safeRightEdge = Math.max(safeLeftEdge + barWidth, window.innerWidth - 364);
    const bottomSafeLimit = Math.max(barHeight + 24, window.innerHeight - 158);

    const aboveTop = rect.top - barHeight - 8;
    const belowTop = rect.bottom + 8;
    let top: number;
    if (aboveTop >= 8 && aboveTop + barHeight <= bottomSafeLimit) {
      top = aboveTop;
    } else if (belowTop + barHeight <= bottomSafeLimit) {
      top = Math.max(8, belowTop);
    } else {
      // Tall/full-viewport component: pin neatly inside the top-left of the visible region so Prompt bar never covers it
      top = Math.max(10, Math.min(rect.top + 10, bottomSafeLimit - barHeight));
    }

    const left = Math.max(safeLeftEdge, Math.min(rect.left, safeRightEdge - barWidth));

    this.breadcrumbBar.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }
}
