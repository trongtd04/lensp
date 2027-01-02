# IMPOSSIBLE.md: Known Technical Limits, Hard Edge Cases & Stop Rules

This file records architectural limits and high-friction cases discovered while building **LensP**, so agents and contributors do not waste quota or retry loops chasing impossible browser/platform behaviors.

## Revert Rate Stop Rule (Addy Osmani Workflow)
- **Stop after 2 failed fix attempts on the same module.** If a fix is reverted or fails verification more than twice on one module, stop patching immediately, document the constraint here, and rewrite the acceptance criteria before touching code again.
- Every new feature brief must ship with automated verification (`npm run typecheck`, `npm run test`, `npm run build`) and visual verification at **1280x800** where UI changes are involved.

---

## Known Impossible / Out-of-Scope Cases (Do Not Retry Blindly)

### 1. Cloudflare Pages Direct Upload with a single browser-exported `index.html`
- **Why it fails:** Cloudflare Pages Direct Upload replaces the entire deployment with only the uploaded files. A browser tab on `/` cannot enumerate sibling static files (`assets/`, images, subpages such as `privacy.html`). Uploading a standalone `index.html` wipes all sibling assets (HTTP 404).
- **Approved behavior:** Download patched `index.html`, instruct the user to paste-replace inside their local website folder, and drag the entire folder into Cloudflare Pages.

### 2. Remote analytics SDK scripts inside Chrome Extension Manifest V3
- **Why it fails:** Chrome Extension MV3 CSP strictly forbids loading remotely hosted JavaScript (`posthog-js` CDN or external `<script>` tags) inside extension pages or service workers, and Chrome Web Store rejects extensions violating remotely hosted code policies.
- **Approved behavior:** Call PostHog HTTP Capture API (`/capture/`) directly via `fetch()` from `src/background/index.ts` using an anonymous UUID in `chrome.storage.local`, with zero PII (no URLs, domains, DOM, text, or code) and an explicit opt-out toggle in Settings.

### 3. Per-instance scoping for `.map()` repeated JSX components (Deferred to V0.2)
- **Why it fails today:** In V0.1.x, static TSX/JSX matching operates on source text and DOM selectors without build-time AST coordinates. Editing a repeated component rendered via `.map()` modifies the shared JSX template rather than one rendered instance.
- **Approved path:** Planned for **V0.2** via a Vite dev source-location plugin (`file:line` metadata) plus an explicit Save Scope selector ("Apply to shared component" vs "Override this instance only").

### 4. Extracting raw `<script>` tags via `webview_browser` `page.content()`
- **Why it fails:** The built-in webview browser strips executable `<script>` elements from serialized `page.content()` / locators and disallows `page.evaluate`.
- **Approved behavior:** Use the browser to verify visual rendering, layout, and 0 console errors; verify raw served `<script>` markup via direct HTTP fetch (`Invoke-WebRequest` / `curl`).

### 5. Automated bypass of third-party dashboard login / Cloudflare / GitHub auth
- **Why it fails:** Platform auth walls and cookies belong to the user's own browser session and cannot be bypassed programmatically.
- **Approved behavior:** Use official OAuth (`oauth-worker/`) or open the target dashboard deep-link alongside the floating non-blocking Setup Co-Pilot card (`SetupGuideOverlay.tsx`).
