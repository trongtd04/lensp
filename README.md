# LensP (v0.1.1)

> **Canva-simple Visual UI & Design System Editor directly on live websites & `localhost`, built for humans and Computer-Use AI Agents.**
> Pick any element on a real webpage, visually style, edit text inline, animate, or re-theme the whole site with **0 AI tokens**. Publish live worldwide in **1 second on ANY website** via a 1-line `<script>` tag (WordPress, Shopify, Webflow, Wix, Cloudflare, static HTML, React), sync straight to `localhost` code, or **Publish Live via 1-Click GitHub (Direct Commit or Safe PR)** with a confirmation modal and **2-level `Ctrl+Z` / `Ctrl+Y`**.

> **Live Interactive Playground (No login required):** https://lensp-playground.trantrong.workers.dev  
> **Launch Demo Video:** [lensp-launch-demo.mp4](./lensp-launch-demo.mp4) (`852 KB`)

---

## Why LensP?

When building web apps with AI (Antigravity, Claude Code, Cursor, Lovable…), waiting 45 seconds and spending tokens just to fix a wrapped headline, tweak padding, test a hover effect, or re-theme a button is painfully slow.

**LensP** floats directly over your live browser with full Shadow DOM & `rem`-to-`px` isolation (pixel-accurate even on YouTube/Webflow `html { font-size: 10px }` sites):

- **0-Token Visual Inspector (`Design` / `Code` modes):** Click 1-shot component switching or drag Marquee multi-select; drag edge handles to resize (auto-snaps to Tailwind `max-w-*` breakpoints, hold `Alt` for free pixels); edit Layout, Fill & Stroke (free decimal `px`), Typography, and Auto Layout (Flex toggle).
- **Canva-style Effects & Motion Presets (Zero Dependency):** Hover-to-preview & 1-click toggle ON/OFF for Glass Blur, Drop Shadow, Accent Glow, Hover Lift/Scale/Shimmer, and Entrance/Loop Animations (`Fade Up`, `Blur In`, `Zoom In`, `Float`, `Pulse Glow`) with speed, Smooth/Spring easing, and live Replay.
- **Brand Kit (Whole-Site Design System Library):**
  - **1-click Whole-Site Scan (0 tokens):** Reads modern `oklch()`, `color(srgb ...)`, SVG logo fills, and up to 6 same-origin subpages automatically.
  - **Import, Sync & Export:** Load `.css` (`:root` / Tailwind `@theme`), `.json` (Figma Variables / W3C Tokens), or `.md` (`DESIGN.md`), live-preview changes across the whole site, sync straight to local code or GitHub, or export `.css`.
- **Universal 1-Line `<script>` `Publish Live` (ANY Website · 1s Global Deploy):**
  - Works on **WordPress, Shopify, Webflow, Wix, Framer, Squarespace, Cloudflare Pages Direct Upload, static HTML, React**, or any custom `.com` / `.vn` domain without needing GitHub or Auto-Deploy.
  - Paste 1 unique `<script>` tag into your site's `<head>` once to prove site ownership. Click **`Publish Live`** to update CSS, Motion `@keyframes`, inline text, Brand Kit, and AI HTML/CSS previews across all devices worldwide in **~1 second** via Cloudflare Edge (`live-worker/`), with instant **`Ctrl+Z`** global rollback.
- **1-Click `Publish Live` via GitHub (Direct Commit or Safe PR):**
  - Connect GitHub in 1 click (`Continue with GitHub`) via the included hardened Cloudflare OAuth Worker (`oauth-worker/`), pick your website repo, and edit your deployed Cloudflare Pages / Vercel / Netlify site directly.
  - Supports **React/Tailwind (`.tsx`/`.jsx`)**, **static HTML (`index.html`)**, and **external CSS (`.css`)** at **0 AI tokens**, plus **AI Smart Patch Fallback** for complex dynamic components, **Safe PR mode** (opens a Pull Request for preview deploys), **Save Confirmation Modal**, and **`Ctrl+Z` commit rollback**.
- **Multi-file Local `Sync Code` + 2-level `Ctrl+Z` / `Ctrl+Y`:** Writes visual & Brand Kit edits directly across your local project files via Local Bridge in under 1 second. Press `Ctrl+Z` to roll back synced code first, then step backward through each UI edit — or `Ctrl+Shift+Z` / `Ctrl+Y` to Redo.
- **6 Built-in Languages + Multi-language Voice Mic:** Switch seamlessly between **English (default), Tiếng Việt, 日本語, 한국어, 简体中文, and Español** from the top Globe menu — automatically syncing the **Voice Mic** speech-recognition language (`en-US`, `vi-VN`, `ja-JP`, `ko-KR`, `zh-CN`, `es-ES`).
- **Model-Agnostic AI Chat:** Switch between **Gemini, ChatGPT, Claude, DeepSeek, Grok, Qwen, and OpenRouter** (via Web AI sessions or API keys) and drag components/tokens straight into the prompt bar.
- **Computer-Use Agent Ready:** Every control exposes unique semantic `role`, `aria-label`, and `data-lensp-action` hooks so autonomous AI agents can operate LensP cleanly via the Accessibility Tree.

---

## Quick Install (15 seconds — No coding required)

1. Download **`lensp-v0.1.1.zip`** from the [Releases](../../releases) page and unzip it.
2. Open Chrome and navigate to `chrome://extensions`.
3. Turn on **Developer mode** (top right) → click **Load unpacked** → select the unzipped folder.
4. Open our free **[Live Interactive Playground](https://lensp-playground.trantrong.workers.dev)** (or any website / `localhost` project) and click the **LensP** icon in your Chrome toolbar (or press `Alt+L`).

---

## Enable `Local Code` (0-Token Multi-file `Sync Code`)

To let LensP write edits directly into your local React / Tailwind / HTML / CSS codebase (with instant HMR and `Ctrl+Z` file rollback), run the zero-dependency Local Bridge in your terminal:

```bash
node bridge/server.mjs <path-to-your-project>
```

Example:

```bash
node bridge/server.mjs ./my-landing-page
```

LensP will automatically detect the running bridge on `http://127.0.0.1:4173` whenever you open your `localhost` app.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + L` | Open / minimize LensP floating panel |
| `Ctrl + Z` / `Cmd + Z` | 2-level Undo (rolls back synced local code or GitHub commit first, then each UI / Brand Kit edit) |
| `Ctrl + Shift + Z` / `Ctrl + Y` | Redo (UI edits, chips, queue reset, Brand Kit changes) |
| `ArrowUp` | Select parent container (while an element is selected) |
| `Alt` + drag edge handle | Free-pixel resize (disables Tailwind `max-w-*` snapping) |
| `Esc` | Close confirmation modal, clear current selection, or exit picker mode |

---

## Build from Source (for Developers)

```bash
npm install
npm run test
npm run build
```

Then load the generated `dist/` folder via **Load unpacked** in `chrome://extensions`.
To self-host your own 1-click GitHub OAuth Worker, see [`oauth-worker/README.md`](./oauth-worker/README.md).

---

## Roadmap

- [x] **V0.1.1:** Floating overlay (Shadow DOM + `rem`-to-`px` isolation), 1-click & Marquee picker, on-page Resize Handles (Tailwind snap), Auto Layout switch, Fill & Stroke, Typography, Effects & Motion Presets (hover-to-preview), Brand Kit (whole-site scan + `.css`/`.json`/`.md` import/export + GitHub sync), multi-file 0-token `Sync Code` (`.tsx`/`.jsx`/`.html`/`.css`), **1-Click GitHub `Publish Live` (Direct Commit & Safe PR + AI Smart Patch Fallback)**, **Save Confirmation Modal**, **6 Languages (`EN/VI/JA/KO/ZH/ES`) + Multi-language Voice Mic**, 2-level `Ctrl+Z` & `Ctrl+Y` Redo, 6-step Onboarding, multi-provider AI Chat, `Design` / `Code` modes, Computer-Use Agent A11y Tree.
- [ ] **V0.2:** Vite source-location plugin for dynamic `.map()` components, `llms.txt`, `npx lensp` CLI wrapper.
- [ ] **V0.3:** Team shared Design System lock, Shopify / WordPress / Webflow API connectors, Notion / Linear handoff.

---

## Feedback & Bug Reports

LensP is currently in **V0.1.1 Beta**. Found a bug or have a feature idea? Open a [GitHub Issue](../../issues) — every piece of feedback helps shape V0.2!

## License

Licensed under **[AGPL-3.0](LICENSE)**. Free for personal use, testing, and open-source contributions. Commercial licensing is available for closed-source / enterprise use.
