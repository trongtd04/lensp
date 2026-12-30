export interface ElementIdentity {
  friendlyLabel: string;
  tagName: string;
  selector: string;
  textSnippet: string;
}

export interface StyleChangeItem {
  property: string;
  tokenBefore: string;
  tokenAfter: string;
  cssBefore: string;
  cssAfter: string;
}

export type ChangeStatus = 'draft' | 'ready';

export interface UIChangeSpec {
  id: string;
  pageUrl: string;
  element: ElementIdentity;
  changes: StyleChangeItem[];
  uxRationale: string;
  status: ChangeStatus;
  createdAt: string;
}

export interface ChangeQueueState {
  pageKey: string;
  items: UIChangeSpec[];
  updatedAt: string;
}
