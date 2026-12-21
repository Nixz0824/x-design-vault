# AGENTS.md — Design & Motion Inspiration Vault

This folder is a personal, locally archived visual design, motion, shader, and UI reference library.

## 1. Selective Remix Rule (Anti-Cloning)

- **Never clone a single entry wholesale** unless the user explicitly asks for a 1:1 clone.
- Read `data/index.md` first — every entry is decomposed into atomic `anatomy` dimensions:
  - `curator_highlight`: The exact craft detail praised by the original author/curator.
  - `layout`, `palette_mood`, `material`, `motion`, `borrow_when`, and `avoid_cloning`.
- Borrow **selectively by dimension** across 2–3 distinct entries, inspect only those 2–3 local thumbnails in `assets/thumbs/`, and declare a brief **Remix Recipe** before coding.

## 2. Single Source of Truth

- `data/catalog.json` — Canonical JSON (v2.1 schema with typed `media.items[]` and `anatomy`).
- `data/catalog.js` & `data/index.md` — Auto-generated mirrors. Always rebuild after edits:
  ```bash
  node scripts/rebuild-index.mjs
  ```

## 3. Syncing & Capturing New References

Use the `x-design-vault` skill (`SKILL.md`) to ingest new X bookmarks (via Ego Lite, Computer Use, Chrome DevTools MCP, or browser console export) or capture any arbitrary web page, then visually inspect thumbnails and fill in `anatomy`.
