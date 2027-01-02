# LensP (v0.1.1)

**Edit any live website visually with 0 AI tokens, and save permanently without reopening an IDE.**

AI coding tools build 80% of your site in minutes. Tweaking one button, fixing a headline, or testing a hover animation still costs 45 seconds of waiting and a prayer that the AI doesn't break the rest of the layout.

**LensP** is a lightweight Chrome extension that floats directly over any live website you own (whether self-coded, AI-built, or already deployed on Cloudflare, GitHub, WordPress, Shopify, Framer, Webflow, or Wix). Click any element, adjust layout, copy, motion, or Brand Kit visually at **0 AI tokens**, and publish permanently via 1-click GitHub (Direct Commit / Safe PR), a 1-line `<script>` tag, or optional local code sync.

> **[Try Live Browser Sandbox (No Install)](https://lensp-playground.trantrong.workers.dev)** · **[Download v0.1.1](../../releases/latest)** · **[Demo Video](./lensp-launch-demo.mp4)**

![LensP Launch Demo](./lensp-launch-demo.gif)

---

## Why 0-Token Visual Editing?

| Small UI tweak *(copy, width, color, motion)* | AI Coding Prompt *(Cursor / Claude / Lovable)* | **LensP** |
| :--- | :--- | :--- |
| **Time per edit** | 30–60s waiting on generation | **~2s directly on the page** |
| **AI token cost** | 2,000–10,000+ tokens | **0 tokens** |
| **Unintended layout regressions** | Frequent | **None · 2-level `Ctrl+Z` / `Ctrl+Y`** |

---

## What It Does

- **Touch the live DOM (`Design` / `Code` modes):** 1-click or Marquee multi-select, edge resize handles with Tailwind `max-w-*` snapping & smart alignment guides (hold `Alt` for exact pixels), double-click inline copy editing, Auto Layout, Fill & Stroke, Typography, and Shadow DOM + `rem`-to-`px` isolation (pixel-accurate even on YouTube/Webflow `html { font-size: 10px }` sites).
- **Zero-dependency Effects & Motion:** Hover-to-preview and 1-click toggle for Glass Blur, Drop Shadow, Accent Glow, Hover Lift/Scale/Shimmer, and Entrance/Loop presets (`Fade Up`, `Blur In`, `Zoom In`, `Float`, `Pulse Glow`) with speed, Smooth/Spring easing, and live Replay.
- **Whole-site Brand Kit:** 1-click scan across same-origin subpages (`oklch()`, `color(srgb)`, SVG logo fills), import/export `.css`, `.json` (Figma Variables / W3C Tokens), and `.md` (`DESIGN.md`), preview site-wide, and sync to code.
- **Publish permanently, 0 AI tokens (no AI agent required):**
  - **1-Click GitHub `Publish Live`:** Direct Commit or Safe PR (with Save Confirmation Modal, AI Smart Patch fallback, and `Ctrl+Z` commit rollback) via `oauth-worker/`.
  - **Universal 1-Line `<script>` `Publish Live`:** Publish CSS, `@keyframes`, copy, and Brand Kit globally to WordPress, Shopify, Webflow, Wix, Framer, Cloudflare Pages, or static HTML via `live-worker/`.
  - **Optional Local `Sync Code` (`localhost`):** Writes edits directly into `.tsx`/`.jsx`/`.html`/`.css` via `bridge/server.mjs` with instant HMR and `Ctrl+Z` file rollback.
- **AI Chat & Computer-Use Ready:** Bring Gemini, ChatGPT, Claude, DeepSeek, Grok, Qwen, or OpenRouter when you actually need AI reasoning (drag components/tokens right into the prompt). Every control exposes semantic `role`, `aria-label`, and `data-lensp-action` hooks for Computer-Use AI agents.
- **6 Languages + Voice Mic:** English (default), Tiếng Việt, 日本語, 한국어, 简体中文, Español.

---

## Quick Install (60 Seconds)

Want to test before installing? Open the **[Live Browser Sandbox](https://lensp-playground.trantrong.workers.dev)** where LensP runs right inside your browser with zero install.

To install on Chrome for your live websites (and optional `localhost` apps):

1. Download **`lensp-v0.1.1.zip`** from the [Releases](../../releases/latest) page and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode** (top right), click **Load unpacked**, and select the unzipped folder.
3. Open any website you own and press **`Alt + L`** (or click the LensP icon).

---

## Optional: Local Code Sync (`localhost`)

To let LensP write edits directly into your local React / Tailwind / HTML / CSS files with `Ctrl+Z` file rollback:

```bash
node bridge/server.mjs ./your-project
```

LensP detects the local bridge automatically on `http://127.0.0.1:4173`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + L` | Open / minimize LensP |
| `Ctrl + Z` / `Cmd + Z` | 2-level Undo (reverts synced code/commit first, then UI & Brand Kit edits) |
| `Ctrl + Shift + Z` / `Ctrl + Y` | Redo |
| `ArrowUp` | Select parent container |
| `Alt` + drag edge | Free-pixel resize (disables Tailwind snapping) |
| `Esc` | Close modal, clear selection, or exit picker |

---

## Build from Source

```bash
npm install
npm run test
npm run build
```

Load the generated `dist/` folder via **Load unpacked** in `chrome://extensions`.  
To self-host the GitHub OAuth Worker, see [`oauth-worker/README.md`](./oauth-worker/README.md).

---

## Roadmap

- [x] **v0.1.1:** Floating Shadow DOM editor, Marquee & 1-click picker, Tailwind snap resize + smart guides, inline text edit, Effects & Motion presets, whole-site Brand Kit, 1-click GitHub `Publish Live` (Direct Commit / Safe PR), Universal `<script>` Live Publish, optional multi-file local `Sync Code`, 2-level `Ctrl+Z` / `Ctrl+Y`, 6 languages + Voice Mic, multi-provider AI Chat, Computer-Use A11y Tree.
- [ ] **v0.2:** Chrome Web Store 1-click install, save-scope selector for shared/repeated `.map()` components (with Vite source-location plugin), streamlined Team Safe PR handoff, `npx lensp` CLI, public Docs + `/llms.txt`.
- [ ] **v0.3:** Team shared Design System lock, Shopify / WordPress / Webflow native connectors, Notion / Linear handoff.

---

## Feedback & License

LensP is in **v0.1.1 Beta**. Open a [GitHub Issue](../../issues) for bugs or feedback.  
Privacy Policy: [lensp.trantrong.workers.dev/privacy](https://lensp.trantrong.workers.dev/privacy) · Licensed under **[AGPL-3.0](LICENSE)** (free for personal use, testing, and open-source contributions; commercial licensing available).
