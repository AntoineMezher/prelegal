# Builds and starts Prelegal in Docker. The database is recreated on every start.
Set-Location (Join-Path $PSScriptRoot "..")
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Prelegal is running at http://localhost:8000"
