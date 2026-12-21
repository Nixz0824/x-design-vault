# Pluggable Browser Acquisition Adapters

`x-design-vault` separates **URL acquisition** (reading a user's private X Bookmarks list) from **media ingestion** (`scripts/ingest-x-urls.mjs`, which requires ZERO browser!). Pick whichever adapter matches the user's agent and environment:

## Tier 1: Ego Lite (`ego-browser`)
Best for fully automated, zero-touch scrolling when Ego Lite is installed and signed into X.
For large/first-time syncs, **probe first** (`probe=1`) before downloading media:
```bash
ego-browser nodejs -e "await import('file:///ABS/PATH/TO/x-design-vault/scripts/adapters/ego-harvest.mjs?vault=/ABS/PATH/TO/design-vault&probe=1')"
```
Then ingest with optional `&limit=25` or `&since=2026-01-01`:
```bash
ego-browser nodejs -e "await import('file:///ABS/PATH/TO/x-design-vault/scripts/adapters/ego-harvest.mjs?vault=/ABS/PATH/TO/design-vault&limit=25')"
```
For single arbitrary web pages or the active browser tab:
```bash
ego-browser nodejs -e "await import('file:///ABS/PATH/TO/x-design-vault/scripts/adapters/ego-capture.mjs?vault=/ABS/PATH/TO/design-vault&url=https%3A%2F%2Fexample.com')"
```

## Tier 2: Built-in Agent Browser / Computer Use / Playwright / Chrome DevTools MCP
Works in **Codex**, **Claude Code (Computer Use / MCP)**, **Cursor**, **Antigravity built-in browser**, or any Playwright-enabled agent:
1. Navigate to `https://x.com/i/bookmarks` in the authenticated browser session (if not signed in, pause and ask the user to log in).
2. Scroll through recent bookmarks and extract an array of `{ "url": "https://x.com/<handle>/status/<id>", "text": "..." }` objects (stopping once already-indexed URLs from `data/catalog.json` appear).
3. Write that array to `<VAULT>/.urls.json` and run the browser-independent core engine:
   ```bash
   node "<SKILL_DIR>/scripts/ingest-x-urls.mjs" --vault "<VAULT>" --file "<VAULT>/.urls.json"
   ```

## Tier 3: Zero-Tooling Universal Browser Export (Chrome / Edge / Arc / Safari / Firefox)
Works for anyone without browser automation tools:
1. Open `https://x.com/i/bookmarks` in your normal browser.
2. Open DevTools Console (`F12` or `Cmd+Option+J`) and run [browser-console-export.js](../scripts/adapters/browser-console-export.js) (edit `MAX_ITEMS` or `SINCE_DATE` at the top if you have years of bookmarks).
3. It scrolls automatically, copies the JSON list to clipboard, and downloads `x-bookmarks-export.json`.
4. Probe or ingest in batches:
   ```bash
   node "<SKILL_DIR>/scripts/ingest-x-urls.mjs" --vault "<VAULT>" --file ./x-bookmarks-export.json --probe
   node "<SKILL_DIR>/scripts/ingest-x-urls.mjs" --vault "<VAULT>" --file ./x-bookmarks-export.json --max 25 --since 2026-01-01
   ```

## Tier 4: Direct X URLs or In-App Quick Capture (No Automation Needed)
- **Batch or single X links**: Pass URLs directly to `ingest-x-urls.mjs --urls "https://x.com/..."` (uses public `api.fxtwitter.com`, zero browser needed).
- **Live local web UI**: Run `node <VAULT>/scripts/vault-server.mjs`, open `http://127.0.0.1:4190/`, and either click **`+ Add`** (supports `Ctrl+V` screenshot paste!) or drag the **`+ Save to Vault`** Bookmarklet to your browser bookmarks bar.
