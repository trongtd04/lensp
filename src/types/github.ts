export type GitHubPublishMode = 'direct' | 'pr';

export interface GitHubRepoBinding {
  owner: string;
  repo: string;
  branch: string;
  publishMode?: GitHubPublishMode;
  deployHookUrl?: string;
  authorizedAt?: string;
  verifiedAt?: string;
}

export interface GitHubConfig {
  token: string;
  /** Optional hosted Cloudflare Worker OAuth base URL (e.g. https://lensp-oauth.workers.dev) */
  oauthWorkerUrl?: string;
  /** Maps siteKey (e.g. "trantrongportfolio.pages.dev") -> GitHub repo binding */
  siteRepos: Record<string, GitHubRepoBinding>;
}

export const EMPTY_GITHUB_CONFIG: GitHubConfig = {
  token: '',
  oauthWorkerUrl: '',
  siteRepos: {},
};

export interface GitHubRepoSummary {
  fullName: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  private: boolean;
  canPush?: boolean;
}

export type GitHubRequest =
  | {
      type: 'GITHUB_LIST_REPOS';
      token: string;
    }
  | {
      type: 'GITHUB_LIST_FILES';
      token: string;
      owner: string;
      repo: string;
      branch: string;
    }
  | {
      type: 'GITHUB_READ_FILE';
      token: string;
      owner: string;
      repo: string;
      branch: string;
      filePath: string;
    }
  | {
      type: 'GITHUB_WRITE_FILE';
      token: string;
      owner: string;
      repo: string;
      branch: string;
      filePath: string;
      content: string;
      message: string;
      sha?: string;
    }
  | {
      type: 'GITHUB_CREATE_BRANCH';
      token: string;
      owner: string;
      repo: string;
      baseBranch: string;
      newBranch: string;
    }
  | {
      type: 'GITHUB_CREATE_PR';
      token: string;
      owner: string;
      repo: string;
      headBranch: string;
      baseBranch: string;
      title: string;
      body: string;
    }
  | {
      type: 'TRIGGER_DEPLOY_HOOK';
      hookUrl: string;
    }
  | {
      type: 'GITHUB_CHECK_DEPLOY';
      token: string;
      owner: string;
      repo: string;
      branch: string;
    }
  | {
      type: 'GITHUB_VERIFY_REPO_MATCH';
      token: string;
      owner: string;
      repo: string;
      branch: string;
      siteHost: string;
      pageTitle: string;
      pageSnippets: string[];
    };

export interface GitHubResponse {
  ok: boolean;
  error?: string;
  repos?: GitHubRepoSummary[];
  files?: string[];
  content?: string;
  sha?: string;
  commitUrl?: string;
  branchName?: string;
  prUrl?: string;
  prNumber?: number;
  deployActive?: boolean;
  deployProvider?: string;
  matched?: boolean;
  matchReason?: string;
}
