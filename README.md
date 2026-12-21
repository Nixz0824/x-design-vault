# x-design-vault

**Turn your X (Twitter) design & motion bookmarks — plus any inspiring web page — into an offline, AI-native Liquid Glass inspiration vault with live multi-video playback, auto-extracted HEX palettes, and anti-cloning atomic design anatomy.**

把你在 X（Twitter）上收藏的设计、动效、Shader 推文与任意惊艳网页，一键沉淀为**离线可看、原生多视频慢放、自动提色卡、专供 AI 按维度混搭借鉴**的个人液态玻璃灵感库 Skill。

---

## Why `x-design-vault`? / 为什么做这个 Skill？

1. **Live Multi-Video, GIF & Gallery Playback (Zero `ffmpeg` Required)**
   - Archives original X videos, looping GIF `.mp4`s, **multi-video threads/posts** (`Clip 1/3`, `Clip 2/3`...), and multi-image galleries locally into `assets/media/`.
   - Includes **Hover Play**, viewport-aware **Autoplay**, interactive timeline scrubbing, and **`0.25× / 0.5× / 1×` slow-motion study** right inside the lightbox.
2. **Atomic Design Anatomy — Remix, Never Clone**
   - Captures the original X author/curator's stated highlight (`curator_highlight`) alongside 6 borrowable dimensions: `layout`, `palette_mood`, `material`, `motion`, `borrow_when`, and `avoid_cloning`.
   - Enforces a **Remix Recipe** protocol so AI agents borrow *only* the motion curve from Entry A, surface material from Entry B, and layout rhythm from Entry C — instead of cloning one page verbatim.
3. **Works With Any AI Coding Agent & Any Browser**
   - Compatible with **Antigravity**, **Claude Code**, **Codex**, **Cursor**, and **Computer Use**.
   - Pluggable 4-tier acquisition adapters:
     - **Tier 1**: Ego Lite (`ego-browser`) automated incremental sync
     - **Tier 2**: Any built-in browser / Computer Use / Playwright / Chrome DevTools MCP
     - **Tier 3**: Universal zero-dependency DevTools Console exporter (`scripts/adapters/browser-console-export.js`) — works in Chrome, Edge, Arc, Safari, Firefox!
     - **Tier 4**: Direct X status URLs (zero browser required!) or in-app `Ctrl+V` screenshot paste + Bookmarklet.
4. **Offline-First & Built to Scale to 1,000+ Items Without Bloat**
   - **Incremental rendering & debounced search**: Renders 36 cards per batch with an `IntersectionObserver` auto-loader and pre-indexed search haystacks so 2,000+ items stay as snappy as 30.
   - **Bounded video decoder LRU pool**: Keeps at most 8 active card `<video>` streams loaded in memory and cleanly releases offscreen decoder buffers without flickering thumbnails.
   - **Smart backlog gating & lean 720p streams**: Probes large multi-year X bookmark backlogs first and asks the user for a batch count (`--max`) or date range (`--since` / `--until`), while defaulting to crisp ~720p (`≤ 1.6 Mbps`) MP4 variants that save 40–60% disk space.
   - **Two-tier AI index**: `data/catalog.json` mirrors into `data/catalog.js` (offline `file://`), `data/index-compact.md` (1-line-per-item directory for fast AI shortlisting even at 1,000+ items), and `data/index.md` (full atomic anatomy).

---

## Quick Start / 快速上手

### 1. Install the Skill / 安装 Skill

Clone this repository into your agent's global or project skills directory:

- **Antigravity**:
  ```bash
  git clone https://github.com/Nixz0824/x-design-vault.git ~/.gemini/config/skills/x-design-vault
  ```
- **Claude Code / Codex / Cursor**:
  ```bash
  git clone https://github.com/Nixz0824/x-design-vault.git ~/.claude/skills/x-design-vault
  # or inside your project: .agents/skills/x-design-vault
  ```

**Requirements / 环境要求**:
- Node.js `>= 18` (zero `npm install` needed!)
- Optional: Python 3 + `Pillow` (`pip install pillow`) for automatic 5-color HEX palette extraction.

### 2. Initialize Your Own Blank Vault / 从零创建你自己的空白灵感库

Ask your AI agent:
> "Initialize a new Design Vault in `./design-vault` using `x-design-vault`."
> 「用 `x-design-vault` 在 `./design-vault` 帮我从零初始化一个我自己的空白灵感库。」

Or run directly:
```bash
node scripts/init-vault.mjs ./design-vault "My Design Vault"
# Optional: pass --demo to preview one synthetic sample card first
```

### 3. Import Your Own X Bookmarks or Web References / 导入你的 X 收藏或网页

- **With Ego Lite / Computer Use / Built-in Browser**:
  > "Sync my recent X design bookmarks into `./design-vault`."
- **With Any Regular Browser (Chrome / Edge / Arc / Safari — No Plugins Needed)**:
  1. Open `https://x.com/i/bookmarks`, open DevTools Console, and run `scripts/adapters/browser-console-export.js` to download `x-bookmarks-export.json`.
  2. Tell your AI agent:
     > "Ingest `x-bookmarks-export.json` into `./design-vault`, inspect every thumbnail, and write atomic anatomy notes."
- **With Direct X Links (Zero Browser Needed)**:
  ```bash
  node scripts/ingest-x-urls.mjs --vault ./design-vault --urls "https://x.com/user/status/123456789"
  ```

### 4. Browse & Remix in Future Design Tasks / 日常浏览与跨项目调用

- Double-click `./design-vault/index.html` to browse offline, OR run `node ./design-vault/scripts/vault-server.mjs` (or `start-vault.ps1` / `start-vault.sh`) and visit `http://127.0.0.1:4190/` for `Ctrl+V` screenshot capture, Bookmarklet saving, and smooth MP4 timeline scrubbing.
- In any future frontend project, just tell your agent:
  > "Check `./design-vault/data/index.md` and propose a Remix Recipe borrowing motion from one reference, material from another, and layout from a third — do not clone any single page."

---

## Repository Layout / 仓库结构

```text
x-design-vault/
├── SKILL.md                             # Main Agent Skill instructions (4 modes + Anti-Cloning Remix Protocol)
├── README.md                            # Bilingual guide
├── LICENSE                              # MIT License
├── references/
│   ├── schema.md                        # v2.1 catalog.json schema (multi-video items[] + atomic anatomy)
│   ├── adapters.md                      # 4-tier browser acquisition adapters
│   └── pitfalls.md                      # Cross-platform proxy, MP4 streaming & offline file:// tips
├── scripts/
│   ├── init-vault.mjs                   # Zero-config blank vault initializer
│   ├── ingest-x-urls.mjs                # Cross-platform browser-independent X multi-media & palette engine
│   ├── rebuild-index.mjs                # catalog.json -> catalog.js + data/index.md mirror generator
│   ├── extract-palette.py               # Optional Pillow 5-color HEX palette extractor
│   └── adapters/
│       ├── ego-harvest.mjs              # Optional Adapter: Ego Lite batch X bookmarks scroller
│       ├── ego-capture.mjs              # Optional Adapter: Ego Lite single URL / active tab capturer
│       └── browser-console-export.js    # Universal Adapter: Any-browser DevTools exporter
└── resources/
    └── vault-template/                  # Clean, blank macOS Liquid Glass vault website template
```

## License

MIT — free to use, fork, and share.
