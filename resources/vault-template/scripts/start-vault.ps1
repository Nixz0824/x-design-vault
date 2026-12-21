$port = 4190
$scriptPath = Join-Path $PSScriptRoot "vault-server.mjs"
Write-Host "Starting Design Vault at http://127.0.0.1:$port/ ..."
Start-Process "http://127.0.0.1:$port/"
node $scriptPath
