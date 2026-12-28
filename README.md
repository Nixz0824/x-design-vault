<p align="center">
  <img src="./docs/images/banner.png" alt="x-design-vault — Offline Liquid Glass Design & Motion Vault" width="100%" />
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0_(No_Claude)-ef4444?style=flat-square" alt="License: MITNC-1.0" /></a>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 18" />
  <img src="https://img.shields.io/badge/Dependencies-Zero_npm_install-5C8DFF?style=flat-square" alt="Zero npm dependencies" />
  <img src="https://img.shields.io/badge/Playback-Multi--Video_0.25x_Slow--Mo-5EE6B5?style=flat-square" alt="Multi-Video Slow-Mo" />
  <img src="https://img.shields.io/badge/Platform-macOS_%7C_Linux_%7C_Windows-8B5CF6?style=flat-square" alt="Cross-Platform" />
</p>

<h3 align="center">
  Stop letting your X (Twitter) design bookmarks rot in a forgotten list.<br/>
  Turn them into an offline, AI-native Liquid Glass visual & motion laboratory.
</h3>

<p align="center">
  别再让 X 收藏夹变成「吃灰坟场」——把你刷到的动效、Shader、液态玻璃与惊艳网页，<br/>
  一键沉淀为<strong>离线可看、原生多视频慢放、自动提色卡、专供 AI 按维度混搭借鉴</strong>的个人视觉灵感库 Skill。
</p>

---

## Visual Tour / 界面实拍预览

> *All screenshots below are captured live from the exact built-in Liquid Glass vault template populated with synthetic showcase art — when you initialize your own vault, you get this exact interface out of the box.*

### 1. Liquid Glass Gallery & Motion Wall / 液态玻璃画廊与动效墙
<p align="center">
  <img src="./docs/images/preview-grid.png" alt="Liquid Glass Gallery View with HEX palettes and instant filtering" width="100%" />
</p>

- **Hover Play & Viewport Autoplay**：悬停即播原帖动效视频 / GIF，或切换 `Autoplay` 自动播放视口内卡片；内置 **8 路视频解码器 LRU 回收池**，千条灵感滚动依然丝滑不涨显存。
- **Instant Multi-Facet Filtering**：按 `Glass & Light` / `Shaders & Dither` / `Motion & 3D` / `Tools & Kits`、5 种色调极性、标签云、HEX 色值与关键词即时检索（预建搜索索引 + `140ms` 防抖 + 每批 **36 张**无感分页加载）。
- **One-Click HEX Palettes**：自动提取每张封面的 5 主色 HEX 色条，单击色块复制色值，或一键复制 CSS `:root` 变量。

### 2. Multi-Clip Slow-Mo & Atomic Design Anatomy / 多片段慢放与原子级拆解弹窗
<p align="center">
  <img src="./docs/images/preview-lightbox.png" alt="Detail Lightbox showing Curator Highlight, Atomic Design Anatomy, multi-slide switcher, and HEX chips" width="100%" />
</p>

- **Original Multi-Video, GIF & Gallery Playback (Zero `ffmpeg`)**：一条推文含 3 段视频或视频+多图混排？全部原生拉取本地，弹窗内直接点击 `▶ 1` / `▶ 2` / `▶ 3` / `Img 4` 切换，并支持 **拖动进度条** 与 **`0.25× / 0.5× / 1×` 慢动作逐帧拉片**。
- **Curator Highlight First**：优先保留原作者 / 转发者在原帖里亲口点出的绝妙之处（往往正是你点收藏的瞬间心动点）。
- **Borrow One Dimension, Never Clone Whole Pages**：顶部标签一键切到 `Motion` / `Layout` / `Palette` / `Material`，点击 **`Copy remix ref for AI`** 即可复制只借用单个维度的结构化 Prompt，并附上 `Avoid cloning` 红线边界。

---

## Why `x-design-vault`? / 核心亮点一览

| Feature | What It Solves / 解决什么痛点 | How It Works / 实现亮点 |
| :--- | :--- | :--- |
| **Multi-Video Slow-Mo** | 静态缩略图根本看不出动效曲线，原帖被删就彻底丢失 | 通过 `api.fxtwitter.com` 抓取 `media.all` 全部视频/GIF/配图到本地 `assets/media/`，本地服务支持 HTTP `206 Byte-Range` 流畅拖拽与 `0.25×` 慢放 |
| **Repo & Comment Links** | 作者常把 GitHub 仓库、npm 包或免费模板藏在正文或评论区 | 自动分离 `repo`（GitHub/GitLab/npm/CodePen）与 `external`（在线演示/模板），提示并补扫作者评论区；卡片直接展示 `Repo ↗` 徽章并写入 AI 索引 |
| **Anti-Cloning Remix** | 直接把参考链接丢给 AI，AI 经常整页 1:1 照搬或堆砌空洞口水话 | 内置 [design-lexicon.md](./references/design-lexicon.md) 通俗精准设计词典 + **26 个受控核心分组标签**，按 5 大视觉维度拆解，AI 编码前必须声明跨 **2–3 条灵感**的 **Remix Recipe** |
| **4-Tier Pluggable Adapters** | 不同用户用不同 Agent 和浏览器，不该绑死某一款工具 | URL 获取与媒体入库彻底解耦：支持 **Ego Lite**、**内置浏览器 / Computer Use / Playwright**、**任意浏览器控制台一键导出**、**零浏览器直贴 URL** |
| **Large Backlog Safeguard** | X 书签攒了三五年几百条，直接全拉会限流且爆上下文 | 同步前先轻量 `--probe`（零媒体下载），新增 **> 25 条**自动暂停并询问范围：按最近收藏条数（`--max`）或时间段（`--since`）分批断点入库 |
| **Built for 1,000+ Items** | 灵感库养大后前端卡顿、磁盘爆炸、AI 读库爆 Token | 前端 36 卡增量渲染 + 8 路视频 LRU 回收；视频默认精选 ~720p（`≤ 1.6 Mbps`）省 40–60% 空间；生成 **两级 AI 索引**（`index-compact.md` 缩小近 6 倍） |

---

## Architecture & Workflows / 架构与工作流

### 1. Decoupled 4-Tier Pipeline (Browser-Independent Core)
```mermaid
flowchart LR
    subgraph A["1. Pick Any Acquisition Adapter"]
        A1["Tier 1: Ego Lite<br/>ego-harvest.mjs"]
        A2["Tier 2: Built-in Browser<br/>Computer Use / MCP"]
        A3["Tier 3: Any Browser Console<br/>browser-console-export.js"]
        A4["Tier 4: Direct X URLs<br/>Zero Browser Needed"]
    end

    subgraph B["2. Backlog Gate & Media Engine (Node >= 18)"]
        P{"--probe Gate<br/>New > 25?"}
        Q["Ask User Scope<br/>--max N / --since Date"]
        I["ingest-x-urls.mjs<br/>All Videos / GIFs / Slides<br/>720p <= 1.6Mbps + HEX"]
    end

    subgraph C["3. Single Source of Truth & Mirrors"]
        DB[("data/catalog.json<br/>Atomic Anatomy v2.1")]
        UI["Liquid Glass Web UI<br/>index.html + catalog.js<br/>36-Card Lazy + 8-Slot Video LRU"]
        AI["Two-Tier AI Index<br/>index-compact.md (Tier 1)<br/>index.md (Tier 2)"]
    end

    A1 & A2 & A3 & A4 --> P
    P -- "Yes (Multi-year backlog)" --> Q --> I
    P -- "No (<= 25 items)" --> I
    I --> DB
    DB --> UI
    DB --> AI
```

### 2. Anti-Cloning Selective Remix Protocol
```mermaid
flowchart LR
    V["AI Scans data/index-compact.md"] --> E1["Entry A<br/>Borrow ONLY Motion Curve"]
    V --> E2["Entry B<br/>Borrow ONLY Glass Material & Palette"]
    V --> E3["Entry C<br/>Borrow ONLY Layout Rhythm"]
    E1 & E2 & E3 --> R["Explicit Remix Recipe<br/>Honoring avoid_cloning Rules"]
    R --> OUT["Fresh, Original UI<br/>Tailored to Your Real Product"]
```

---

## Quick Start / 三分钟从零上手

### Step 1 · Install the Skill / 安装 Skill

**Requirements / 环境要求**：
- **Node.js `>= 18`**（零第三方依赖，无需 `npm install`）
- *Optional*：Python 3 + `Pillow`（`pip install pillow`），用于自动提取 5 色 HEX 色卡

Clone this repository into your AI coding agent's skills directory:

- **Antigravity**:
  ```bash
  git clone https://github.com/Nixz0824/x-design-vault.git ~/.gemini/config/skills/x-design-vault
  ```
- **Codex / Cursor / Windsurf / OpenCode**:
  ```bash
  git clone https://github.com/Nixz0824/x-design-vault.git .agents/skills/x-design-vault
  ```

### Step 2 · Initialize Your Own Blank Vault / 初始化属于你的空白灵感库

Just tell your agent:
> **"Initialize a new Design Vault in `./design-vault` using `x-design-vault`."**
> 「用 `x-design-vault` 在 `./design-vault` 帮我从零初始化一个空白灵感库。」

Or run the CLI directly:
```bash
node scripts/init-vault.mjs ./design-vault "My Design Vault"
# Optional: add --demo to preview one synthetic sample card before importing your own links
```

### Step 3 · Import Your X Bookmarks or Favorite Web Pages / 导入灵感

Choose whichever way fits your workflow best:

- **Option A — Any Agent with Browser / Ego Lite / Computer Use**:
  > *"Sync my recent X design bookmarks into `./design-vault`."*
  *(If you have years of bookmarks, the agent automatically probes first and asks how many recent items or which date range you want to ingest.)*

- **Option B — Any Normal Browser (Chrome / Edge / Arc / Safari / Firefox — Zero Plugins)**:
  1. Open `https://x.com/i/bookmarks`, press `F12` (`Cmd+Option+J`) to open Console, and paste [`scripts/adapters/browser-console-export.js`](./scripts/adapters/browser-console-export.js) (edit `MAX_ITEMS` or `SINCE_DATE` at the top if needed).
  2. It copies the JSON list and downloads `x-bookmarks-export.json`.
  3. Tell your agent:
     > *"Ingest `x-bookmarks-export.json` into `./design-vault`, inspect every thumbnail, and write atomic design anatomy."*

- **Option C — Direct X Links (Zero Browser Needed)**:
  ```bash
  node scripts/ingest-x-urls.mjs --vault ./design-vault --urls "https://x.com/user/status/123456789"
  ```

<details>
<summary><strong>Pro Tip: Handling Multi-Year Bookmark Backlogs / 多年历史书签分批采集参数</strong></summary>

```bash
# 1. Dry-run probe (zero media downloaded; shows count & date span)
node scripts/ingest-x-urls.mjs --vault ./design-vault --file ./x-bookmarks-export.json --probe

# 2. Ingest the latest 25 bookmarks from 2026 onward (crisp 720p <= 1.6 Mbps)
node scripts/ingest-x-urls.mjs --vault ./design-vault --file ./x-bookmarks-export.json --max 25 --since 2026-01-01
```
Re-running later automatically skips already-archived URLs so you can chip away at old bookmarks whenever you like.
</details>

### Step 4 · Browse Offline & Remix in Real Projects / 离线浏览与跨项目调用

- **Browse offline**: Double-click `./design-vault/index.html` directly, **or** start the zero-dependency local server for `Ctrl+V` screenshot capture, one-click X Bookmarklet saving, and HTTP `206` video scrubbing:
  ```bash
  node ./design-vault/scripts/vault-server.mjs
  # Then open http://127.0.0.1:4190/
  ```
- **Call from any future design task**:
  > *"Scan `./design-vault/data/index-compact.md`, propose a Remix Recipe borrowing motion from one entry, surface material from another, and layout rhythm from a third — inspect only those 3 local thumbnails and do NOT clone any single reference."*

---

## Repository Structure / 仓库目录

```text
x-design-vault/
├── SKILL.md                             # Main Agent Skill instructions (4 modes + Backlog Gate + Anti-Cloning)
├── README.md                            # Bilingual visual guide
├── LICENSE                              # MIT + NO CLAUDE License (MITNC-1.0)
├── docs/
│   └── images/                          # Hero banner & synthetic Liquid Glass UI screenshots
├── references/
│   ├── schema.md                        # v2.3 catalog.json schema (multi-video, repo, optional typography)
│   ├── design-lexicon.md                # Plain-language craft terms & 26-tag controlled vocabulary
│   ├── adapters.md                      # 4-tier pluggable browser acquisition adapters
│   └── pitfalls.md                      # Cross-platform proxy, MP4 206 streaming & file:// offline tips
├── scripts/
│   ├── init-vault.mjs                   # Zero-config blank vault initializer
│   ├── ingest-x-urls.mjs                # Cross-platform browser-independent X multi-media & palette engine
│   ├── rebuild-index.mjs                # Mirrors catalog.json -> catalog.js + index-compact.md + index.md
│   ├── extract-palette.py               # Optional Pillow 5-color HEX extractor
│   └── adapters/
│       ├── ego-harvest.mjs              # Optional Adapter 1: Ego Lite probe + incremental X bookmarks sync
│       ├── ego-capture.mjs              # Optional Adapter 1: Ego Lite single URL / active tab capturer
│       └── browser-console-export.js    # Universal Adapter 3: Any-browser DevTools exporter (MAX_ITEMS / SINCE_DATE)
└── resources/
    └── vault-template/                  # Built-in Liquid Glass website template (blank catalog.json)
```

---

## License / 许可证

This project is licensed under the **MIT + NO CLAUDE License (`MITNC-1.0`)** (`SPDX-License-Identifier: LicenseRef-MITNC-1.0`).

- **Permissive for everyone else**: Individuals, teams, researchers, open communities, and other companies are free to use, copy, modify, merge, publish, distribute, sublicense, and commercially deploy this work without restriction.
- **Excluded Party**: **Anthropic, PBC**, its affiliates, personnel acting on its behalf, and its automated systems, crawlers, models, products, and training/evaluation pipelines (including **Claude**, **Claude Code**, **ClaudeBot**, and related systems) are expressly excluded and granted **no license or right of any kind**.

See the full legal text in [LICENSE](./LICENSE).
