# LensP GitHub OAuth Worker (1-Click Sign in with GitHub)

A zero-dependency Cloudflare Worker (free tier) that powers 1-click **Sign in with GitHub** inside the LensP Chrome Extension so users never have to create a Personal Access Token manually.

## 3-Minute Setup

1. **Create a GitHub OAuth App** at `https://github.com/settings/developers`:
   - **Homepage URL:** `https://lensp.dev` (or your repo URL)
   - **Authorization callback URL:** `https://<your-worker>.workers.dev/auth/callback`
2. **Add your secrets to Cloudflare Workers:**
   ```bash
   cd oauth-worker
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   ```
3. **Deploy:**
   ```bash
   npx wrangler deploy
   ```
4. Paste your deployed Worker URL (`https://<your-worker>.workers.dev`) into **LensP → Environment → GitHub Live → OAuth Worker URL** (or set it as the default in `PromptComposer.tsx`).
