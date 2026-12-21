# Cross-Platform Operational Pitfalls & Fixes

1. **Multi-video X posts**:
   Always store all media in `media.items[]` (`kind: "video" | "gif" | "image"`). The vault frontend renders a numbered slide bar (`▶ 1`, `▶ 2`, `Img 3`) with full `0.25x / 0.5x / 1x` slow-motion scrubbing on every video/GIF slide.

2. **Proxy environments (especially Windows)**:
   Node's built-in `fetch()` ignores Windows WinINet proxy settings. `scripts/ingest-x-urls.mjs` automatically falls back to PowerShell WinINet on `win32` if direct `fetch()` times out. On macOS/Linux behind a proxy, set `HTTPS_PROXY`.

3. **Sandboxed agent terminals**:
   Run network or browser-IPC commands (`ingest-x-urls.mjs`, `ego-browser nodejs`, `vault-server.mjs`) with network/unsandboxed access when required, while keeping local index rebuilds (`rebuild-index.mjs`) sandboxed.

4. **Offline `file://` compatibility**:
   Always run `rebuild-index.mjs` after editing `data/catalog.json` so `data/catalog.js` stays in sync. That guarantees users can double-click `index.html` offline with all thumbnails, HEX palettes, and local `.mp4` videos working cleanly.

5. **Smooth MP4 seeking over HTTP**:
   `vault-server.mjs` implements HTTP `206 Partial Content` byte-range streaming for `.mp4` and `.webm` files so timeline scrubbing and looping in Chromium/Safari remain instantaneous.

6. **Python Pillow is optional**:
   If `python3` / `python` with `Pillow` is installed, `extract-palette.py` pre-computes 5 authentic HEX swatches on disk. If Pillow is unavailable, `ingest-x-urls.mjs` falls back cleanly and users can still inspect or extract palettes in the browser.
