#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${VAULT_PORT:-4190}"
echo "Starting Design Vault at http://127.0.0.1:${PORT}/ ..."
if command -v open >/dev/null 2>&1; then
  (sleep 1 && open "http://127.0.0.1:${PORT}/") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "http://127.0.0.1:${PORT}/") &
fi
node "${SCRIPT_DIR}/vault-server.mjs"
