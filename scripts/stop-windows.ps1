# Stops and removes the Prelegal container.
Set-Location (Join-Path $PSScriptRoot "..")
docker compose down
