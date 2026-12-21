# My Design & Motion Vault

Offline-first personal inspiration library powered by [x-design-vault](https://github.com/your-handle/x-design-vault).

- **Offline browse**: Double-click `index.html` directly (`file://`).
- **Full interactive mode** (with `+ Add`, `Ctrl+V` screenshot paste, Bookmarklet capture, and HTTP 206 MP4 seeking):
  - Windows: run `scripts/start-vault.ps1`
  - macOS / Linux: run `bash scripts/start-vault.sh`
  - Or run `node scripts/vault-server.mjs` and open `http://127.0.0.1:4190/`.
- **AI Lookup**: Point any coding agent (Antigravity, Codex, Cursor, Windsurf, OpenCode) to `__VAULT_ROOT__` — it will read `AGENTS.md` and `data/index-compact.md` / `data/index.md` automatically.
