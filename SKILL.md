---
name: x-design-vault
description: >-
  Build, sync, deconstruct, and selectively remix a personal offline visual
  design, motion, shader, and UI inspiration vault from X (Twitter) bookmarks
  and arbitrary web pages. Works across Antigravity, Codex, Cursor, Windsurf,
  OpenCode, and Computer Use with pluggable browser adapters (Ego Lite, built-in
  browser / Computer Use, Chrome DevTools MCP, or zero-dependency browser console
  export).
  Use this skill to initialize a new blank Design Vault from scratch, sync X
  bookmarks with multi-video/GIF/gallery archival and HEX palettes, capture any
  single X post or web page, or selectively borrow specific design dimensions
  (motion, layout, palette, material) during frontend tasks without cloning whole
  references.
---

# X & Web Design Inspiration Vault (`x-design-vault`)

Read [schema.md](./references/schema.md) when editing `data/catalog.json`, [design-lexicon.md](./references/design-lexicon.md) for plain-language craft terms and the 26-tag controlled vocabulary, [adapters.md](./references/adapters.md) to pick the best X bookmark acquisition path for your environment, and [pitfalls.md](./references/pitfalls.md) for cross-platform proxy/offline tips.

## Vault Discovery & First-Run Onboarding (Zero-to-One)

Resolve the user's vault directory `<VAULT>` in this priority order:
1. Explicitly named by the user in the prompt.
2. `DESIGN_VAULT_DIR` environment variable or `.design-vault.json` (`{ "vaultRoot": "..." }`) in the workspace root.
3. Default `./design-vault` in the current workspace.

**First-Run Rule**: Before running Sync or Capture, check whether `<VAULT>/data/catalog.json` exists. If it does **not** exist, automatically initialize a fresh blank vault from scratch first:
```bash
node "<SKILL_DIR>/scripts/init-vault.mjs" "<VAULT>" "My Design Vault"
```
Never seed a new user's vault with someone else's personal bookmarks.

## Core Design Philosophy: Deconstruct & Remix, Never Clone

Every bookmarked post is **NOT a template to copy wholesale**. Capture the author/curator's own stated highlight (`anatomy.curator_highlight`)—usually the exact reason the user saved it—decompose the work into independently borrowable dimensions (`layout`, `palette_mood`, `material`, `motion`), and during design tasks borrow **selectively across 2–3 distinct entries** instead of cloning one page end-to-end.

## Choose the Right Mode

| User Intent | Mode | Key Script / File |
| :--- | :--- | :--- |
| "Initialize my own design vault" / first run | **1. Init Blank Vault** | [init-vault.mjs](./scripts/init-vault.mjs) |
| "Sync my X bookmarks into my vault" | **2. Sync X Bookmarks** | [adapters.md](./references/adapters.md) → [ingest-x-urls.mjs](./scripts/ingest-x-urls.mjs) |
| "Save this X link / webpage / current tab to vault" | **3. Capture Single URL / Tab** | [ingest-x-urls.mjs](./scripts/ingest-x-urls.mjs) / browser screenshot |
| "Borrow motion/layout/palette/material from my vault" | **4. Selective Remix Lookup** | `<VAULT>/data/index.md` |

---

## Mode 1: Initialize a Brand-New Blank Design Vault

```bash
node "<SKILL_DIR>/scripts/init-vault.mjs" "<VAULT>" "My Design Vault"
```
Pass `--demo` only if the user asks to preview a sample card before importing their own bookmarks.

---

## Mode 2: Sync X Bookmarks (Adapter-Agnostic Pipeline)

### Step 0 — Large Backlog Safeguard (Probe → Ask → Batch)
Users often have hundreds or thousands of X bookmarks accumulated over multiple years. **Never blindly scroll all the way to the bottom or download hundreds of videos in one unconfirmed pass.**
1. **Probe first (zero media downloaded)**: Scan only the first 2–4 screens (e.g., `?probe=1` on Ego Lite, or `ingest-x-urls.mjs --file <urls> --probe`) to count new unindexed candidates and inspect their date range.
2. **Threshold gate**:
   - If new design-relevant candidates are **≤ 25**: proceed directly with full ingestion.
   - If the feed still has more after 3–4 scrolls **OR** new candidates **> 25** (or span multiple months/years): **pause and ask the user to pick a scope** before downloading media:
     1. **By most-recently-bookmarked count (recommended default)**: e.g. *"Latest 20 / 50 bookmarks first"* (`--max 25` or `--max 50`). Because X orders bookmarks by *bookmark time* (not tweet creation date), count-based batching avoids missing older gems bookmarked recently.
     2. **By tweet date range**: e.g. *"Last 30 days / Last 3 months / Since 2026-01-01"* (`--since YYYY-MM-DD --until YYYY-MM-DD`).
     3. **By visual topic filter**: e.g. *"Motion & Shader posts only, skip static typography"*.
3. **Checkpointed batches**: Even for a large chosen range, ingest and curate in batches of **15–25 items** so `catalog.json` is saved incrementally and re-running later resumes seamlessly via URL deduplication.

### Step A — Obtain the X Bookmark URL List (pick the first available adapter)
See [adapters.md](./references/adapters.md) for details:
1. **Ego Lite (`ego-browser`)**: Probe with `?vault=<VAULT>&probe=1`, then run `?vault=<VAULT>&limit=25` (or `&since=YYYY-MM-DD`).
2. **Built-in Browser / Computer Use / Playwright / Chrome DevTools MCP**: Open `https://x.com/i/bookmarks` in the user's authenticated browser tool, scroll incrementally to collect new `{ url, datetime, text }` items into `<VAULT>/.urls.json`, then run Step B (use `--probe` first if large).
3. **Zero-Tooling Universal Fallback (Any Browser)**: Have the user paste [browser-console-export.js](./scripts/adapters/browser-console-export.js) (configurable `MAX_ITEMS` and `SINCE_DATE`) into DevTools Console on `https://x.com/i/bookmarks` to export `x-bookmarks-export.json`, then run Step B.

### Step B — Ingest All Media (Multi-Video, Multi-GIF, Multi-Photo) & HEX Palettes
```bash
node "<SKILL_DIR>/scripts/ingest-x-urls.mjs" --vault "<VAULT>" --file "<VAULT>/.urls.json" --max 25
```
Optional flags: `--since YYYY-MM-DD`, `--until YYYY-MM-DD`, `--max-bitrate 1600000` (default crisp ~720p stream saving 40–60% disk space), `--probe` (dry-run count/date check).
This browser-independent Node.js engine downloads **all** videos, looping GIF `.mp4`s, and companion photos per tweet into `<VAULT>/assets/media/` (as typed `media.items[]`), downloads cover thumbnails to `<VAULT>/.staging-thumbs/`, extracts 5-color HEX palettes via [extract-palette.py](./scripts/extract-palette.py), and writes `<VAULT>/.pending-harvest.json`.

### Step C — Curate, Capture Repo/Comment Links, Visually Inspect & Deconstruct Anatomy
1. Read `<VAULT>/.pending-harvest.json`. Filter out non-design noise and merge quote/parent tweets covering the same project.
2. **Capture open-source repo & comment links (`repo` + `external`)**: `ingest-x-urls.mjs` automatically extracts GitHub/GitLab/npm/CodePen links into `repo` and live demos/docs/templates into `external` from both the main tweet and quoted tweet. Whenever a candidate has `hasCommentLinkHint: true` (e.g. *"link in comments / reply / thread / open source"*) and no `repo` yet, check the author's first 1–3 replies (via Ego Lite / built-in browser / Computer Use) and save any discovered repository URL in `repo` or free template/demo URL in `external`.
3. **Read the tweet text first** to extract the creator/curator's exact highlight into `anatomy.curator_highlight`.
4. **Inspect every kept thumbnail visually** with your image reader before writing metadata.
5. Move kept thumbnails from `<VAULT>/.staging-thumbs/` to `<VAULT>/assets/thumbs/<clean-id>.<ext>`, prepend curated entries (including `repo`, `external`, `media`, and `anatomy` with optional `typography`) to `<VAULT>/data/catalog.json` following [schema.md](./references/schema.md) and [design-lexicon.md](./references/design-lexicon.md) (use **2–4 tags strictly from the 26 canonical tags**, and write concrete observable design cues instead of vague fluff), and delete staging files (`.pending-harvest.json`, `.staging-thumbs/`, `.urls.json`).
6. **Rebuild offline & AI mirrors**:
   ```bash
   node "<SKILL_DIR>/scripts/rebuild-index.mjs" "<VAULT>"
   ```

---

## Mode 3: Capture a Single X Post or Arbitrary Web Page

- **Single X status URL (ZERO browser required!)**:
  ```bash
  node "<SKILL_DIR>/scripts/ingest-x-urls.mjs" --vault "<VAULT>" --urls "https://x.com/handle/status/123456789"
  ```
  Then inspect the staged thumbnail, write `anatomy`, append to `data/catalog.json`, and run `rebuild-index.mjs`.
- **Any arbitrary web page** (Awwwards, Dribbble, portfolios, demos):
  Capture a desktop `1440×900` screenshot using Ego Lite ([ego-capture.mjs](./scripts/adapters/ego-capture.mjs)), your built-in browser/Playwright/Computer Use tool, or let the user paste a screenshot via `Ctrl+V` inside the vault's `+ Add` modal. Extract its 5-color HEX palette with [extract-palette.py](./scripts/extract-palette.py), inspect the screenshot, append to `data/catalog.json`, and run `rebuild-index.mjs`.

---

## Mode 4: Selective Remix Lookup (Anti-Cloning Protocol)

Whenever designing or redesigning a UI using the vault:
1. Identify the exact dimensions needed (`motion`, `layout`, `palette_mood`, `material`, or `curator_highlight`).
2. **Two-tier scalable scan**:
   - For small vaults (`≤ 80` items): read `<VAULT>/data/index.md` once.
   - For large vaults (`> 80` items): read `<VAULT>/data/index-compact.md` first (1 line per entry; stays compact even at 1,000+ items) to shortlist **2–3 distinct IDs contributing DIFFERENT dimensions**, then read ONLY those 2–3 entries' full `anatomy` from `<VAULT>/data/catalog.json`.
3. Visually inspect ONLY those 2–3 local thumbnails in `<VAULT>/assets/thumbs/`.
4. **Declare an explicit Remix Recipe BEFORE coding** stating what single dimension is borrowed from each entry and what is discarded.
5. **Hard Anti-Cloning Rule**: Never copy a single reference's full composition, subject matter, copy, or brand unless the user explicitly requests a 1:1 clone. Honor every entry's `avoid_cloning` boundary.
