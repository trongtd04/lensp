import type { ElementIdentity } from './change-spec';
import type { DesignTokenSet } from './tokens';

export type SupportedCssProperty =
  | 'color'
  | 'backgroundColor'
  | 'padding'
  | 'gap'
  | 'borderRadius'
  | 'boxShadow'
  | 'fontSize'
  | 'fontWeight'
  | 'fontStyle'
  | 'textAlign'
  | 'width'
  | 'maxWidth'
  | 'height'
  | 'display'
  | 'flexDirection'
  | 'justifyContent'
  | 'alignItems'
  | 'opacity'
  | 'backdropFilter'
  | 'border'
  | 'transition'
  | 'animation'
  | 'hoverEffect'
  | 'textContent';

export type PickerMode = 'click' | 'marquee';

export interface BreadcrumbItem {
  /** 0 = selected element, 1 = direct parent, 2 = grandparent, ... */
  depthFromTarget: number;
  tagName: string;
  displayLabel: string;
  selector: string;
}

export interface ElementRectSnapshot {
  width: number;
  height: number;
  top: number;
  left: number;
}

export interface SelectedElementPayload {
  pageUrl: string;
  identity: ElementIdentity;
  rect: ElementRectSnapshot;
  breadcrumbs: BreadcrumbItem[];
  classNames: string[];
  computedSummary: {
    color: string;
    backgroundColor: string;
    fontSize: string;
    fontWeight: string;
    fontStyle: string;
    textAlign: string;
    padding: string;
    gap: string;
    borderRadius: string;
    boxShadow: string;
    width: string;
    maxWidth: string;
    height: string;
    display: string;
    flexDirection: string;
    justifyContent: string;
    alignItems: string;
    opacity: string;
    backdropFilter: string;
    border: string;
    transition: string;
    animation: string;
    hoverEffect: string;
    textContent?: string;
  };
}

export interface PickerStateSnapshot {
  enabled: boolean;
  mode: PickerMode;
  selected: SelectedElementPayload | null;
  selectedList: SelectedElementPayload[];
  activeSelectedIndex: number;
  pageUrl: string;
}

export interface PreviewApplyResult {
  selector: string;
  property: SupportedCssProperty;
  cssBefore: string;
  cssAfter: string;
}

export type ExtensionMessage =
  | { type: 'PING' }
  | { type: 'GET_PICKER_STATE' }
  | { type: 'TOGGLE_PICKER'; enabled: boolean; mode?: PickerMode }
  | { type: 'SET_PICKER_MODE'; mode: PickerMode }
  | { type: 'SELECT_ANCESTOR'; depthFromTarget: number }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'SCAN_TOKENS' }
  | {
      type: 'APPLY_STYLE_PREVIEW';
      selector: string;
      property: SupportedCssProperty;
      value: string;
    }
  | {
      type: 'REVERT_STYLE_PREVIEW';
      selector: string;
      property?: SupportedCssProperty;
    }
  | { type: 'RESET_ALL_PREVIEWS' }
  | { type: 'PICKER_STATE_UPDATED'; payload: PickerStateSnapshot };

export type ExtensionResponse =
  | {
      ok: true;
      state?: PickerStateSnapshot;
      tokens?: DesignTokenSet;
      preview?: PreviewApplyResult;
    }
  | { ok: false; error: string };
