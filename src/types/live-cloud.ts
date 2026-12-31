export const DEFAULT_LIVE_CLOUD_URL = 'https://lensp-live.trantrong.workers.dev';

export interface LiveCloudSiteBinding {
  siteId: string;
  writeKey: string;
  scriptUrl: string;
  scriptTag: string;
  /** Set ONLY after LensP confirms the live page actually loads this exact scriptTag */
  verifiedAt?: string;
}

export interface LiveCloudConfig {
  workerUrl?: string;
  sites: Record<string, LiveCloudSiteBinding>;
}

export const EMPTY_LIVE_CLOUD_CONFIG: LiveCloudConfig = {
  workerUrl: DEFAULT_LIVE_CLOUD_URL,
  sites: {},
};

export interface LiveCloudTextPatch {
  selector: string;
  text: string;
}

export interface LiveCloudHtmlPatch {
  selector: string;
  html: string;
}

export type LiveCloudRequest =
  | {
      type: 'LIVE_CLOUD_REGISTER';
      workerUrl?: string;
      domain: string;
    }
  | {
      type: 'LIVE_CLOUD_PUBLISH';
      workerUrl?: string;
      siteId: string;
      writeKey: string;
      css: string;
      texts: LiveCloudTextPatch[];
      htmls: LiveCloudHtmlPatch[];
      merge?: boolean;
    }
  | {
      type: 'LIVE_CLOUD_REVERT';
      workerUrl?: string;
      siteId: string;
      writeKey: string;
    }
  | {
      type: 'LIVE_CLOUD_CLEAR';
      workerUrl?: string;
      siteId: string;
      writeKey: string;
    };

export interface LiveCloudResponse {
  ok: boolean;
  error?: string;
  siteId?: string;
  writeKey?: string;
  scriptUrl?: string;
  scriptTag?: string;
  version?: number;
  updatedAt?: string;
  reverted?: boolean;
  cleared?: boolean;
}
