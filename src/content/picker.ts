import type {
  PickerMode,
  PickerStateSnapshot,
  SelectedElementPayload,
  SupportedCssProperty,
} from '../types/messages';
import {
  buildBreadcrumbChain,
  buildFriendlyLabel,
  extractTextSnippet,
  formatBreadcrumbLabel,
  generateStableSelector,
} from '../utils/selector';
import { snapPxToTailwindMaxWidth } from '../utils/tailwind-mapper';
import { PickerOverlayUI, type AlignmentGuide, type ResizeEdge } from './overlay-ui';

export interface CanvasResizeCommitPayload {
  selector: string;
  targetElement: HTMLElement;
  property: SupportedCssProperty;
  value: string;
  tokenName?: string;
}

export interface InlineTextCommitPayload {
  selector: string;
  targetElement: HTMLElement;
  before: string;
  after: string;
}

interface ActiveTextEditSession {
  el: HTMLElement;
  selector: string;
  originalText: string;
  prevContentEditable: string | null;
  prevOutline: string;
  prevOutlineOffset: string;
  prevCursor: string;
}

const INLINE_TEXT_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'span', 'a', 'button', 'label', 'li',
  'small', 'strong', 'em', 'b', 'i',
  'td', 'th', 'dt', 'dd', 'figcaption', 'blockquote', 'caption', 'legend', 'summary',
]);

const SINGLE_LINE_TEXT_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'a', 'span', 'label', 'small', 'strong', 'em', 'td', 'th',
]);

function isTextEditableElement(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  if (['input', 'textarea', 'select', 'img', 'svg', 'video', 'canvas', 'iframe', 'script', 'style', 'body', 'html'].includes(tag)) {
    return false;
  }
  const hasBlockChild = Array.from(el.children).some((child) =>
    ['div', 'section', 'article', 'main', 'header', 'footer', 'nav', 'ul', 'ol', 'table', 'form', 'p'].includes(
      child.tagName.toLowerCase(),
    ),
  );
  if (hasBlockChild) return false;
  if (INLINE_TEXT_TAGS.has(tag)) return true;
  return el.children.length === 0 && (el.textContent?.trim().length ?? 0) > 0;
}

interface ActiveResizeSession {
  edge: ResizeEdge;
  startX: number;
  startY: number;
  startLeft: number;
  startRight: number;
  startTop: number;
  startWidth: number;
  startHeight: number;
  targetEl: HTMLElement;
  property: 'maxWidth' | 'width' | 'height';
  kebabProp: string;
  prevInlineVal: string;
  prevInlinePrio: string;
  lastValue: string;
  lastTokenName?: string;
  peerRects: DOMRect[];
}

export class ElementPickerController {
  private enabled = false;
  private mode: PickerMode = 'click';
  private hoveredEl: Element | null = null;
  private selectedEls: Element[] = [];
  private activeIndex = 0;
  private selectionHistory: { elements: Element[]; activeIndex: number }[] = [];
  private overlay: PickerOverlayUI;
  private rafId: number | null = null;
  private repositionRafId: number | null = null;
  private resizeSettleTimer: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private dragStart: { x: number; y: number } | null = null;
  private isDraggingMarquee = false;
  private startedOutsideSelection = false;
  private pageDragOrigin: { x: number; y: number } | null = null;
  private suppressNextClick = false;
  private onStateChange: (snapshot: PickerStateSnapshot) => void;
  private onDragSelectedFromPage: ((x: number, y: number) => void) | null = null;
  private onSelectionHistoryPushed: (() => void) | null = null;
  private onCanvasResizeCommit: ((payload: CanvasResizeCommitPayload) => void) | null = null;
  private onInlineTextCommit: ((payload: InlineTextCommitPayload) => void) | null = null;
  private activeResize: ActiveResizeSession | null = null;
  private activeTextEdit: ActiveTextEditSession | null = null;
  private lastSelectionMouseDownAt = 0;

  constructor(onStateChange: (snapshot: PickerStateSnapshot) => void) {
    this.onStateChange = onStateChange;
    this.overlay = new PickerOverlayUI({
      onSelectAncestor: (depth) => this.selectAncestor(depth),
      onClearSelection: () => this.clearSelection(),
      onStartResize: (edge, event) => this.startCanvasResize(edge, event),
    });
  }

  public setOnDragSelectedFromPage(handler: ((x: number, y: number) => void) | null): void {
    this.onDragSelectedFromPage = handler;
  }

  public setOnSelectionHistoryPushed(handler: (() => void) | null): void {
    this.onSelectionHistoryPushed = handler;
  }

  public setOnCanvasResizeCommit(
    handler: ((payload: CanvasResizeCommitPayload) => void) | null,
  ): void {
    this.onCanvasResizeCommit = handler;
  }

  public setOnInlineTextCommit(
    handler: ((payload: InlineTextCommitPayload) => void) | null,
  ): void {
    this.onInlineTextCommit = handler;
  }

  public isEditingInlineText(): boolean {
    return this.activeTextEdit !== null;
  }

  private startInlineTextEdit(el: HTMLElement): void {
    if (this.activeTextEdit?.el === el) return;
    if (this.activeTextEdit) {
      this.finishInlineTextEdit(true);
    }

    const selector = generateStableSelector(el);
    const originalText = el.textContent ?? '';
    this.activeTextEdit = {
      el,
      selector,
      originalText,
      prevContentEditable: el.getAttribute('contenteditable'),
      prevOutline: el.style.outline,
      prevOutlineOffset: el.style.outlineOffset,
      prevCursor: el.style.cursor,
    };

    el.setAttribute('contenteditable', 'true');
    el.style.outline = '2px solid #3b82f6';
    el.style.outlineOffset = '2px';
    el.style.cursor = 'text';
    document.documentElement.style.cursor = '';

    el.addEventListener('blur', this.handleInlineTextBlur);
    el.addEventListener('keydown', this.handleInlineTextKeyDown, true);
    el.addEventListener('input', this.handleInlineTextInput);

    el.focus();
    // Place caret at end of text
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // Ignore selection API errors
    }
  }

  private handleInlineTextInput = (): void => {
    if (this.activeTextEdit) {
      this.refreshSelectedOverlay(false);
    }
  };

  private handleInlineTextKeyDown = (event: KeyboardEvent): void => {
    if (!this.activeTextEdit) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.finishInlineTextEdit(false);
      return;
    }
    const tag = this.activeTextEdit.el.tagName.toLowerCase();
    const isCommitEnter =
      event.key === 'Enter' &&
      ((!event.shiftKey && SINGLE_LINE_TEXT_TAGS.has(tag)) || event.ctrlKey || event.metaKey);
    if (isCommitEnter) {
      event.preventDefault();
      event.stopPropagation();
      this.finishInlineTextEdit(true);
    }
  };

  private handleInlineTextBlur = (): void => {
    if (this.activeTextEdit) {
      this.finishInlineTextEdit(true);
    }
  };

  private finishInlineTextEdit(commit: boolean): void {
    const session = this.activeTextEdit;
    if (!session) return;
    this.activeTextEdit = null;

    const { el, selector, originalText, prevContentEditable, prevOutline, prevOutlineOffset, prevCursor } =
      session;

    el.removeEventListener('blur', this.handleInlineTextBlur);
    el.removeEventListener('keydown', this.handleInlineTextKeyDown, true);
    el.removeEventListener('input', this.handleInlineTextInput);

    if (prevContentEditable === null) {
      el.removeAttribute('contenteditable');
    } else {
      el.setAttribute('contenteditable', prevContentEditable);
    }
    el.style.outline = prevOutline;
    el.style.outlineOffset = prevOutlineOffset;
    el.style.cursor = prevCursor;

    const nextText = (el.textContent ?? '').replace(/\u00a0/g, ' ');
    if (!commit || nextText === originalText) {
      el.textContent = originalText;
      this.refreshSelectedOverlay(false);
      return;
    }

    // Restore original right before committing so DomPreviewEngine records the true original for Undo
    el.textContent = originalText;
    this.onInlineTextCommit?.({
      selector,
      targetElement: el,
      before: originalText,
      after: nextText,
    });
    this.refreshSelectedOverlay(true);
  }

  private handleDoubleClick = (event: MouseEvent): void => {
    if (this.overlay.isOwnEvent(event)) return;
    const activeEl = this.selectedEls[this.activeIndex];
    if (!activeEl || !isTextEditableElement(activeEl)) return;
    const target = event.target as Node | null;
    if (target && (activeEl === target || activeEl.contains(target))) {
      event.preventDefault();
      event.stopPropagation();
      this.startInlineTextEdit(activeEl);
    }
  };

  private startCanvasResize(edge: ResizeEdge, event: MouseEvent): void {
    const activeEl = this.selectedEls[this.activeIndex];
    if (!(activeEl instanceof HTMLElement)) return;

    const rect = activeEl.getBoundingClientRect();
    let targetEl: HTMLElement = activeEl;
    let property: 'maxWidth' | 'width' | 'height' = edge === 's' ? 'height' : 'width';

    if (edge === 'e' || edge === 'w') {
      const selfHasMaxW =
        Array.from(activeEl.classList).some((c) => /^max-w-/.test(c)) ||
        window.getComputedStyle(activeEl).maxWidth !== 'none';

      if (selfHasMaxW) {
        property = 'maxWidth';
      } else {
        // Smart parent detection: if direct parent caps width via max-w-* (e.g. div.max-w-2xl > h2), widen parent!
        const parent = activeEl.parentElement;
        if (parent && parent.tagName.toLowerCase() !== 'body') {
          const parentRect = parent.getBoundingClientRect();
          const parentHasMaxW =
            Array.from(parent.classList).some((c) => /^max-w-/.test(c)) ||
            window.getComputedStyle(parent).maxWidth !== 'none';
          if (parentHasMaxW && Math.abs(parentRect.width - rect.width) <= 48) {
            targetEl = parent;
            property = 'maxWidth';
          }
        }
      }
    }

    const targetRect = targetEl.getBoundingClientRect();
    const kebabProp =
      property === 'maxWidth' ? 'max-width' : property === 'height' ? 'height' : 'width';

    // Collect nearby visible sibling & peer rects for Figma-style Smart Alignment Guides
    const peerCandidates = new Set<Element>();
    const parent = targetEl.parentElement;
    if (parent) {
      Array.from(parent.children).forEach((child) => peerCandidates.add(child));
      const grandParent = parent.parentElement;
      if (grandParent && grandParent.tagName.toLowerCase() !== 'html') {
        Array.from(grandParent.children).forEach((uncle) => {
          peerCandidates.add(uncle);
          Array.from(uncle.children).slice(0, 6).forEach((cousin) => peerCandidates.add(cousin));
        });
      }
    }
    const peerRects: DOMRect[] = [];
    for (const peer of peerCandidates) {
      if (
        peer === targetEl ||
        targetEl.contains(peer) ||
        peer.contains(targetEl) ||
        this.overlay.isOwnElement(peer)
      ) {
        continue;
      }
      const pr = peer.getBoundingClientRect();
      if (
        pr.width < 20 ||
        pr.height < 14 ||
        pr.bottom < -120 ||
        pr.top > window.innerHeight + 120 ||
        pr.right < -120 ||
        pr.left > window.innerWidth + 120
      ) {
        continue;
      }
      peerRects.push(pr);
      if (peerRects.length >= 24) break;
    }

    this.activeResize = {
      edge,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: targetRect.left,
      startRight: targetRect.right,
      startTop: targetRect.top,
      startWidth: targetRect.width,
      startHeight: targetRect.height,
      targetEl,
      property,
      kebabProp,
      prevInlineVal: targetEl.style.getPropertyValue(kebabProp),
      prevInlinePrio: targetEl.style.getPropertyPriority(kebabProp),
      lastValue: '',
      peerRects,
    };

    document.documentElement.style.userSelect = 'none';
    window.addEventListener('mousemove', this.handleResizeMove, true);
    window.addEventListener('mouseup', this.handleResizeUp, true);
  }

  private computeResizeGuides(session: ActiveResizeSession, cur: DOMRect): AlignmentGuide[] {
    const guides: AlignmentGuide[] = [];
    const seenLineKeys = new Set<string>();
    const EDGE_TOL = 2.5;
    const DIM_TOL = 2.5;

    if (session.edge === 's') {
      const curBottom = cur.bottom;
      let matchedHeightPeer: DOMRect | null = null;
      for (const pr of session.peerRects) {
        for (const peerY of [pr.bottom, pr.top]) {
          if (Math.abs(curBottom - peerY) <= EDGE_TOL) {
            const key = `h:${Math.round(peerY)}`;
            if (!seenLineKeys.has(key)) {
              seenLineKeys.add(key);
              guides.push({
                kind: 'line',
                orientation: 'h',
                pos: peerY,
                start: Math.min(cur.left, pr.left) - 10,
                end: Math.max(cur.right, pr.right) + 10,
              });
            }
          }
        }
        if (!matchedHeightPeer && Math.abs(cur.height - pr.height) <= DIM_TOL) {
          matchedHeightPeer = pr;
        }
      }
      if (matchedHeightPeer) {
        const hLabel = `= ${Math.round(cur.height)}px`;
        guides.push({
          kind: 'ruler',
          orientation: 'h',
          left: cur.right + 8,
          top: cur.top,
          length: cur.height,
          label: hLabel,
        });
        guides.push({
          kind: 'ruler',
          orientation: 'h',
          left: matchedHeightPeer.right + 8,
          top: matchedHeightPeer.top,
          length: matchedHeightPeer.height,
          label: hLabel,
        });
      }
    } else {
      const movingX = session.edge === 'e' ? cur.right : cur.left;
      let matchedWidthPeer: DOMRect | null = null;
      for (const pr of session.peerRects) {
        const peerCenter = pr.left + pr.width / 2;
        for (const peerX of [pr.right, pr.left, peerCenter]) {
          if (Math.abs(movingX - peerX) <= EDGE_TOL) {
            const key = `v:${Math.round(peerX)}`;
            if (!seenLineKeys.has(key)) {
              seenLineKeys.add(key);
              guides.push({
                kind: 'line',
                orientation: 'v',
                pos: peerX,
                start: Math.min(cur.top, pr.top) - 10,
                end: Math.max(cur.bottom, pr.bottom) + 10,
              });
            }
          }
        }
        if (!matchedWidthPeer && Math.abs(cur.width - pr.width) <= DIM_TOL) {
          matchedWidthPeer = pr;
        }
      }
      if (matchedWidthPeer) {
        const wLabel = `= ${Math.round(cur.width)}px`;
        guides.push({
          kind: 'ruler',
          orientation: 'w',
          left: cur.left,
          top: cur.bottom + 8,
          length: cur.width,
          label: wLabel,
        });
        guides.push({
          kind: 'ruler',
          orientation: 'w',
          left: matchedWidthPeer.left,
          top: matchedWidthPeer.bottom + 8,
          length: matchedWidthPeer.width,
          label: wLabel,
        });
      }
    }

    return guides.slice(0, 8);
  }

  private handleResizeMove = (event: MouseEvent): void => {
    const session = this.activeResize;
    if (!session) return;
    event.preventDefault();

    const SNAP_TOL = 5;
    let snappedPeerHint: string | null = null;

    if (session.edge === 's') {
      let nextH = Math.max(20, Math.round(session.startHeight + (event.clientY - session.startY)));
      if (!event.altKey) {
        const projectedBottom = session.startTop + nextH;
        for (const pr of session.peerRects) {
          if (Math.abs(projectedBottom - pr.bottom) <= SNAP_TOL) {
            nextH = Math.max(20, Math.round(pr.bottom - session.startTop));
            snappedPeerHint = 'Aligned';
            break;
          }
          if (Math.abs(nextH - pr.height) <= 4) {
            nextH = Math.max(20, Math.round(pr.height));
            snappedPeerHint = `= ${nextH}px`;
            break;
          }
        }
      }
      const val = `${nextH}px`;
      session.targetEl.style.setProperty('height', val, 'important');
      session.lastValue = val;
      session.lastTokenName = undefined;
      this.overlay.showResizeBadge(
        snappedPeerHint ? `H ${nextH}px · ${snappedPeerHint}` : `H ${nextH}px`,
        event.clientX,
        event.clientY,
      );
    } else {
      const dx = session.edge === 'e' ? event.clientX - session.startX : session.startX - event.clientX;
      let rawW = Math.max(64, Math.round(session.startWidth + dx));

      if (!event.altKey) {
        for (const pr of session.peerRects) {
          const projectedEdge =
            session.edge === 'e' ? session.startLeft + rawW : session.startRight - rawW;
          if (Math.abs(projectedEdge - pr.right) <= SNAP_TOL && session.edge === 'e') {
            rawW = Math.max(64, Math.round(pr.right - session.startLeft));
            snappedPeerHint = 'Aligned';
            break;
          }
          if (Math.abs(projectedEdge - pr.left) <= SNAP_TOL && session.edge === 'w') {
            rawW = Math.max(64, Math.round(session.startRight - pr.left));
            snappedPeerHint = 'Aligned';
            break;
          }
          if (Math.abs(rawW - pr.width) <= 4) {
            rawW = Math.max(64, Math.round(pr.width));
            snappedPeerHint = `= ${rawW}px`;
            break;
          }
        }
      }

      if (session.property === 'maxWidth' && !event.altKey && !snappedPeerHint) {
        const snapped = snapPxToTailwindMaxWidth(rawW);
        const val = `${snapped.px}px`;
        session.targetEl.style.setProperty('max-width', val, 'important');
        session.lastValue = val;
        session.lastTokenName = snapped.twClass;
        const badgeText = snapped.twClass
          ? `${snapped.twClass} · ${snapped.px}px`
          : `max-w ${snapped.px}px`;
        this.overlay.showResizeBadge(badgeText, event.clientX, event.clientY);
      } else {
        const val = `${rawW}px`;
        session.targetEl.style.setProperty(session.kebabProp, val, 'important');
        session.lastValue = val;
        session.lastTokenName = undefined;
        this.overlay.showResizeBadge(
          snappedPeerHint ? `W ${rawW}px · ${snappedPeerHint}` : `W ${rawW}px`,
          event.clientX,
          event.clientY,
        );
      }
    }

    const curRect = session.targetEl.getBoundingClientRect();
    this.overlay.showAlignmentGuides(this.computeResizeGuides(session, curRect));
    this.overlay.updateSelectedPositions(this.selectedEls, this.activeIndex);
  };

  private handleResizeUp = (): void => {
    const session = this.activeResize;
    if (!session) return;
    this.activeResize = null;
    document.documentElement.style.userSelect = '';
    window.removeEventListener('mousemove', this.handleResizeMove, true);
    window.removeEventListener('mouseup', this.handleResizeUp, true);
    this.overlay.hideResizeBadge();
    this.overlay.hideAlignmentGuides();

    // Restore pre-drag inline style so DomPreviewEngine captures the true before-state cleanly
    if (session.prevInlineVal) {
      session.targetEl.style.setProperty(session.kebabProp, session.prevInlineVal, session.prevInlinePrio);
    } else {
      session.targetEl.style.removeProperty(session.kebabProp);
    }

    if (session.lastValue && this.onCanvasResizeCommit) {
      this.onCanvasResizeCommit({
        selector: generateStableSelector(session.targetEl),
        targetElement: session.targetEl,
        property: session.property,
        value: session.lastValue,
        tokenName: session.lastTokenName,
      });
    }
    this.refreshSelectedOverlay();
  };

  public setLeftSafeMargin(px: number): void {
    this.overlay.setLeftSafeMargin(px);
    if (this.selectedEls.length > 0) {
      this.overlay.updateSelectedPositions(this.selectedEls, this.activeIndex);
    }
  }

  public setEnabled(enabled: boolean, mode?: PickerMode): PickerStateSnapshot {
    if (mode) {
      this.mode = mode;
    }

    if (this.enabled === enabled) {
      const snapshot = this.getSnapshot();
      this.onStateChange(snapshot);
      return snapshot;
    }

    this.enabled = enabled;
    if (enabled) {
      this.attachListeners();
      document.documentElement.style.cursor = 'crosshair';
    } else {
      this.detachListeners();
      this.overlay.hideHover();
      this.overlay.hideMarquee();
      this.hoveredEl = null;
      this.dragStart = null;
      this.isDraggingMarquee = false;
      this.startedOutsideSelection = false;
      document.documentElement.style.cursor = '';
    }

    const snapshot = this.getSnapshot();
    this.onStateChange(snapshot);
    return snapshot;
  }

  public setMode(mode: PickerMode): PickerStateSnapshot {
    this.mode = mode;
    const snapshot = this.getSnapshot();
    this.onStateChange(snapshot);
    return snapshot;
  }

  public setActiveSelectedIndex(index: number): PickerStateSnapshot {
    if (index < 0 || index >= this.selectedEls.length) {
      return this.getSnapshot();
    }
    this.activeIndex = index;
    const activeEl = this.selectedEls[this.activeIndex];
    if (activeEl) {
      this.overlay.showSelectedList(
        this.selectedEls,
        this.activeIndex,
        buildBreadcrumbChain(activeEl, 5),
      );
    }
    const snapshot = this.getSnapshot();
    this.onStateChange(snapshot);
    return snapshot;
  }

  public selectBySelector(selector: string): boolean {
    try {
      const el = document.querySelector(selector);
      if (!el || this.overlay.isOwnElement(el)) return false;
      if (el instanceof HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      this.setSelection([el], 0);
      return true;
    } catch {
      return false;
    }
  }

  public selectAncestor(depthFromTarget: number): PickerStateSnapshot {
    const activeEl = this.selectedEls[this.activeIndex];
    if (!activeEl || depthFromTarget <= 0) {
      return this.getSnapshot();
    }

    let current: Element | null = activeEl;
    for (let i = 0; i < depthFromTarget; i += 1) {
      if (!current.parentElement || current.parentElement.tagName.toLowerCase() === 'html') {
        break;
      }
      current = current.parentElement;
    }

    if (current && current !== activeEl) {
      const nextList = [...this.selectedEls];
      nextList[this.activeIndex] = current;
      this.setSelection(nextList, this.activeIndex);
    }
    return this.getSnapshot();
  }

  public undoSelection(): boolean {
    while (this.selectionHistory.length > 0) {
      const prev = this.selectionHistory.pop()!;
      const valid = prev.elements.filter((el) => document.contains(el));
      if (valid.length === 0 && prev.elements.length > 0) continue;
      this.setSelection(valid, prev.activeIndex, false);
      return true;
    }
    return false;
  }

  public clearSelection(recordHistory = true): PickerStateSnapshot {
    if (recordHistory && this.selectedEls.length > 0) {
      this.pushSelectionHistory();
    }
    this.selectedEls = [];
    this.activeIndex = 0;
    this.overlay.hideSelected();
    this.detachPositionListeners();
    const snapshot = this.getSnapshot();
    this.onStateChange(snapshot);
    return snapshot;
  }

  public getSnapshot(): PickerStateSnapshot {
    const selectedList = this.selectedEls.map((el) => this.buildSelectedPayload(el));
    const safeIdx = Math.min(this.activeIndex, Math.max(0, selectedList.length - 1));
    return {
      enabled: this.enabled,
      mode: this.mode,
      selected: selectedList[safeIdx] ?? null,
      selectedList,
      activeSelectedIndex: safeIdx,
      pageUrl: window.location.href,
    };
  }

  public selectDirectChild(childIndex: number): PickerStateSnapshot {
    const activeEl = this.selectedEls[this.activeIndex];
    if (!activeEl) return this.getSnapshot();
    const visibleChildren = this.getVisibleDirectChildren(activeEl);
    const target = visibleChildren[childIndex];
    if (target) {
      const nextList = [...this.selectedEls];
      nextList[this.activeIndex] = target;
      this.setSelection(nextList, this.activeIndex);
    }
    return this.getSnapshot();
  }

  public getActiveElementChildren(): { label: string; tagName: string }[] {
    const activeEl = this.selectedEls[this.activeIndex];
    if (!activeEl) return [];
    return this.getVisibleDirectChildren(activeEl)
      .slice(0, 6)
      .map((child) => ({
        label: formatBreadcrumbLabel(child),
        tagName: child.tagName.toLowerCase(),
      }));
  }

  private getVisibleDirectChildren(el: Element): Element[] {
    return Array.from(el.children).filter((child) => {
      if (this.overlay.isOwnElement(child)) return false;
      const tag = child.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'br') return false;
      const r = child.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  public refreshSelectedOverlay(notifyState = true): PickerStateSnapshot {
    this.selectedEls = this.selectedEls.filter((el) => document.contains(el));
    if (this.selectedEls.length > 0) {
      this.activeIndex = Math.min(this.activeIndex, this.selectedEls.length - 1);
      this.overlay.updateSelectedPositions(this.selectedEls, this.activeIndex);
    } else {
      this.overlay.hideSelected();
    }
    const snapshot = this.getSnapshot();
    if (notifyState) {
      this.onStateChange(snapshot);
    }
    return snapshot;
  }

  private pushSelectionHistory(): void {
    this.selectionHistory.push({
      elements: [...this.selectedEls],
      activeIndex: this.activeIndex,
    });
    if (this.selectionHistory.length > 50) {
      this.selectionHistory.shift();
    }
    this.onSelectionHistoryPushed?.();
  }

  private setSelection(elements: Element[], activeIdx = 0, recordHistory = true): void {
    const unique: Element[] = [];
    for (const el of elements) {
      if (!unique.includes(el)) unique.push(el);
    }

    if (recordHistory) {
      const same =
        unique.length === this.selectedEls.length &&
        unique.every((el, idx) => el === this.selectedEls[idx]);
      if (!same) {
        this.pushSelectionHistory();
      }
    }

    this.selectedEls = unique;
    this.activeIndex = Math.min(activeIdx, Math.max(0, unique.length - 1));

    if (unique.length === 0) {
      this.clearSelection(false);
      return;
    }

    const activeEl = unique[this.activeIndex];
    this.overlay.hideHover();
    this.overlay.showSelectedList(unique, this.activeIndex, buildBreadcrumbChain(activeEl, 5));
    this.attachPositionListeners();

    const snapshot = this.getSnapshot();
    this.onStateChange(snapshot);
  }

  private isPointInsideSelection(x: number, y: number): boolean {
    return this.selectedEls.some((el) => {
      const r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }

  private findElementsInRect(x1: number, y1: number, x2: number, y2: number): Element[] {
    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);
    const marqueeArea = Math.max(1, (right - left) * (bottom - top));

    const contained: Element[] = [];
    let bestFallback: Element | null = null;
    let bestIou = 0;

    const candidates = document.querySelectorAll('body *');
    for (const el of Array.from(candidates)) {
      if (this.overlay.isOwnElement(el)) continue;
      const tag = el.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'br') continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 6 || rect.height < 6) continue;

      const interLeft = Math.max(left, rect.left);
      const interRight = Math.min(right, rect.right);
      const interTop = Math.max(top, rect.top);
      const interBottom = Math.min(bottom, rect.bottom);
      if (interRight <= interLeft || interBottom <= interTop) continue;

      const interArea = (interRight - interLeft) * (interBottom - interTop);
      const elArea = rect.width * rect.height;
      const coverageOfElement = interArea / Math.max(1, elArea);

      // If at least 65% of this element is inside the marquee box, include it as a candidate
      if (coverageOfElement >= 0.65) {
        contained.push(el);
      }

      const unionArea = marqueeArea + elArea - interArea;
      const iou = interArea / Math.max(1, unionArea);
      if (iou > bestIou) {
        bestIou = iou;
        bestFallback = el;
      }
    }

    // Deduplicate nested descendants: keep top-level components inside the marquee
    const topLevel = contained.filter(
      (el) => !contained.some((other) => other !== el && other.contains(el)),
    );

    if (topLevel.length > 0) {
      return topLevel.slice(0, 12);
    }

    return bestFallback ? [bestFallback] : [];
  }

  private buildSelectedPayload(el: Element): SelectedElementPayload {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);

    return {
      pageUrl: window.location.href,
      identity: {
        friendlyLabel: buildFriendlyLabel(el),
        tagName: el.tagName.toLowerCase(),
        selector: generateStableSelector(el),
        textSnippet: extractTextSnippet(el, 80),
      },
      rect: {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        top: Math.round(rect.top),
        left: Math.round(rect.left),
      },
      breadcrumbs: buildBreadcrumbChain(el, 5),
      classNames: Array.from(el.classList),
      computedSummary: {
        color: style.color,
        backgroundColor: style.backgroundColor,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight || '400',
        fontStyle: style.fontStyle || 'normal',
        textAlign: style.textAlign || 'left',
        padding: style.padding,
        gap: style.gap === 'normal' ? '0px' : style.gap,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
        width: `${Math.round(rect.width)}px`,
        maxWidth: style.maxWidth === 'none' ? 'none' : style.maxWidth,
        height: `${Math.round(rect.height)}px`,
        display: style.display || 'block',
        flexDirection: style.flexDirection || 'row',
        justifyContent: style.justifyContent || 'flex-start',
        alignItems: style.alignItems || 'stretch',
        opacity: style.opacity || '1',
        backdropFilter: style.backdropFilter || 'none',
        border: style.borderWidth === '0px' ? 'none' : `${style.borderWidth} ${style.borderStyle} ${style.borderColor}`,
        transition: style.transitionDuration === '0s' ? 'none' : style.transition,
        animation: style.animationName === 'none' ? 'none' : style.animation,
        hoverEffect: (el instanceof HTMLElement && el.dataset.lenspHover) || 'none',
        textContent: (el.textContent ?? '').trim(),
      },
    };
  }

  // Illustrator-like selection behavior:
  // - If component(s) are selected, clicking/dragging INSIDE them is locked (cannot draw a new marquee over them).
  // - Clicking OUTSIDE deselects; dragging starting OUTSIDE starts a fresh multi-component marquee.
  private handleMouseDown = (event: MouseEvent): void => {
    if (this.activeTextEdit) {
      const target = event.target as Node | null;
      if (target && (this.activeTextEdit.el === target || this.activeTextEdit.el.contains(target))) {
        return;
      }
      this.finishInlineTextEdit(true);
    }
    if (!this.enabled || this.overlay.isOwnEvent(event)) return;
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    if (this.selectedEls.length > 0 && this.isPointInsideSelection(event.clientX, event.clientY)) {
      const now = Date.now();
      const activeEl = this.selectedEls[this.activeIndex];
      const isDoubleClick = event.detail >= 2 || now - this.lastSelectionMouseDownAt < 380;
      this.lastSelectionMouseDownAt = now;
      if (isDoubleClick && activeEl && isTextEditableElement(activeEl)) {
        this.pageDragOrigin = null;
        this.dragStart = null;
        this.startInlineTextEdit(activeEl);
        return;
      }
      this.dragStart = null;
      this.isDraggingMarquee = false;
      this.startedOutsideSelection = false;
      this.pageDragOrigin = { x: event.clientX, y: event.clientY };
      return;
    }

    this.lastSelectionMouseDownAt = Date.now();
    this.pageDragOrigin = null;
    this.startedOutsideSelection = this.selectedEls.length > 0;
    this.dragStart = { x: event.clientX, y: event.clientY };
    this.isDraggingMarquee = false;
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (this.activeTextEdit) return;
    if (!this.enabled) return;

    // Dragging directly from a selected component on the webpage -> hand off to FloatingApp drag pill
    if (this.pageDragOrigin) {
      const dx = Math.abs(event.clientX - this.pageDragOrigin.x);
      const dy = Math.abs(event.clientY - this.pageDragOrigin.y);
      if (dx >= 5 || dy >= 5) {
        this.pageDragOrigin = null;
        this.onDragSelectedFromPage?.(event.clientX, event.clientY);
      }
      return;
    }

    if (this.dragStart) {
      const dx = Math.abs(event.clientX - this.dragStart.x);
      const dy = Math.abs(event.clientY - this.dragStart.y);
      if (dx >= 8 || dy >= 8) {
        this.isDraggingMarquee = true;
        this.overlay.hideHover();
        this.overlay.showMarquee(
          this.dragStart.x,
          this.dragStart.y,
          event.clientX,
          event.clientY,
        );
      }
      return;
    }

    // While a selection is active and cursor is inside it, show grab cursor so user knows they can drag it into Prompt
    if (this.selectedEls.length > 0 && this.isPointInsideSelection(event.clientX, event.clientY)) {
      this.overlay.hideHover();
      this.hoveredEl = null;
      document.documentElement.style.cursor = 'grab';
      return;
    }

    document.documentElement.style.cursor = 'crosshair';

    if (this.overlay.isOwnEvent(event)) {
      this.overlay.hideHover();
      this.hoveredEl = null;
      return;
    }

    const target = event.target as Element | null;
    if (!target || this.overlay.isOwnElement(target) || target === this.hoveredEl) {
      return;
    }

    this.hoveredEl = target;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }

    this.rafId = requestAnimationFrame(() => {
      if (!this.enabled || !this.hoveredEl || this.isDraggingMarquee) return;
      this.overlay.showHover(this.hoveredEl, formatBreadcrumbLabel(this.hoveredEl));
    });
  };

  private handleMouseUp = (event: MouseEvent): void => {
    if (this.pageDragOrigin) {
      this.pageDragOrigin = null;
      return;
    }
    if (!this.enabled || !this.dragStart) return;

    const start = this.dragStart;
    const wasMarquee = this.isDraggingMarquee;
    const wasOutside = this.startedOutsideSelection;

    this.dragStart = null;
    this.isDraggingMarquee = false;
    this.startedOutsideSelection = false;
    this.overlay.hideMarquee();

    event.preventDefault();
    event.stopPropagation();

    this.suppressNextClick = true;
    setTimeout(() => {
      this.suppressNextClick = false;
    }, 80);

    if (wasMarquee) {
      const matched = this.findElementsInRect(start.x, start.y, event.clientX, event.clientY);
      if (matched.length > 0) {
        this.setSelection(matched, 0);
      } else if (wasOutside) {
        this.clearSelection();
      }
      return;
    }

    // 1-click direct switching: clicking any other element immediately selects it (use '×' or Esc to deselect)
    const el = document.elementFromPoint(event.clientX, event.clientY);
    if (el && !this.overlay.isOwnElement(el)) {
      this.setSelection([el], 0);
    }
  };

  private handleClick = (event: MouseEvent): void => {
    if (this.activeTextEdit) {
      const target = event.target as Node | null;
      if (target && (this.activeTextEdit.el === target || this.activeTextEdit.el.contains(target))) {
        return;
      }
    }
    if (!this.enabled || this.overlay.isOwnEvent(event)) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    if (this.suppressNextClick) return;
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.activeTextEdit) return;
    if (event.key === 'Escape') {
      if (this.dragStart) {
        this.dragStart = null;
        this.isDraggingMarquee = false;
        this.overlay.hideMarquee();
        return;
      }
      if (this.selectedEls.length > 0) {
        event.preventDefault();
        this.clearSelection();
      } else if (this.enabled) {
        event.preventDefault();
        this.setEnabled(false);
      }
      return;
    }

    if (event.key === 'ArrowUp' && this.selectedEls.length > 0) {
      const tag = (event.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      event.preventDefault();
      this.selectAncestor(1);
    }
  };

  private handleReposition = (): void => {
    if (this.selectedEls.length === 0) return;
    if (this.repositionRafId === null) {
      this.repositionRafId = requestAnimationFrame(() => {
        this.repositionRafId = null;
        this.refreshSelectedOverlay(false);
      });
    }
    // Second settle pass so flex/grid reflows after viewport resize always snap tightly
    if (this.resizeSettleTimer !== null) {
      window.clearTimeout(this.resizeSettleTimer);
    }
    this.resizeSettleTimer = window.setTimeout(() => {
      this.resizeSettleTimer = null;
      if (this.selectedEls.length > 0) {
        this.refreshSelectedOverlay(false);
      }
    }, 120);
  };

  private attachListeners(): void {
    document.addEventListener('mousedown', this.handleMouseDown, true);
    document.addEventListener('mousemove', this.handleMouseMove, true);
    document.addEventListener('mouseup', this.handleMouseUp, true);
    document.addEventListener('click', this.handleClick, true);
    document.addEventListener('keydown', this.handleKeyDown, true);
  }

  private detachListeners(): void {
    document.removeEventListener('mousedown', this.handleMouseDown, true);
    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('mouseup', this.handleMouseUp, true);
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
  }

  private attachPositionListeners(): void {
    window.addEventListener('scroll', this.handleReposition, true);
    window.addEventListener('resize', this.handleReposition, true);
    document.addEventListener('dblclick', this.handleDoubleClick, true);
    if (!this.resizeObserver && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleReposition());
      this.resizeObserver.observe(document.documentElement);
    }
  }

  private detachPositionListeners(): void {
    window.removeEventListener('scroll', this.handleReposition, true);
    window.removeEventListener('resize', this.handleReposition, true);
    document.removeEventListener('dblclick', this.handleDoubleClick, true);
    if (this.activeTextEdit) {
      this.finishInlineTextEdit(true);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.resizeSettleTimer !== null) {
      window.clearTimeout(this.resizeSettleTimer);
      this.resizeSettleTimer = null;
    }
  }
}
