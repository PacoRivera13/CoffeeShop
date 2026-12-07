# Smoke test of a running compose stack on http://localhost:8080, normally the demo stack right after a fresh start:
#   docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build; scripts/smoke.ps1
# Waits for the API, checks the demo catalogue and the favicon, then runs the full purchase flow (npm run e2e:full) with
# the Admin from .env. Its KPI step expects the demo stock counts, so changing stock by hand makes it fail (down -v resets).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$baseUrl = 'http://localhost:8080'
$timeoutS = if ($env:SMOKE_TIMEOUT_S) { [int]$env:SMOKE_TIMEOUT_S } else { 300 }
$demoProducts = @('Chiapas Altura', 'Veracruz Pluma', 'Oaxaca Pluma Hidalgo', 'Huehuetenango', 'Yirgacheffe', 'Cerrado')

function Fail([string] $Message) {
    Write-Host "SMOKE FAILED: $Message" -ForegroundColor Red
    & docker compose logs --tail=100 api worker 2>&1 | Out-Host
    exit 1
}

function Get-Status([string] $Url) {
    try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 $Url).StatusCode } catch { 0 }
}

if (-not (Test-Path .env)) { Fail 'missing .env (copy .env.example to .env)' }
foreach ($line in Get-Content .env) {
    if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
    $key, $value = $line -split '=', 2
    Set-Item -Path "env:$($key.Trim())" -Value $value
}
if (-not $env:Admin__Email -or -not $env:Admin__Password) { Fail 'set Admin__Email and Admin__Password in .env' }

Write-Host "Waiting up to $timeoutS s for $baseUrl/api/health..."
$deadline = (Get-Date).AddSeconds($timeoutS)
while ((Get-Status "$baseUrl/api/health") -ne 200) {
    if ((Get-Date) -gt $deadline) { Fail "/api/health did not return 200 within $timeoutS s" }
    Start-Sleep -Seconds 3
}
Write-Host 'API is healthy.'

try { $products = Invoke-RestMethod -TimeoutSec 10 "$baseUrl/api/products" } catch { Fail 'GET /api/products failed' }
$missing = @($demoProducts | Where-Object { $products.name -notcontains $_ })
if ($missing.Count -gt 0) { Fail "catalogue is missing demo products: $($missing -join ', ')" }
Write-Host "Catalogue lists the $($demoProducts.Count) demo products."

if ((Get-Status "$baseUrl/favicon.svg") -ne 200) { Fail '/favicon.svg did not return 200' }
Write-Host 'favicon.svg is served.'

if (-not (Test-Path web/node_modules)) { Fail "run 'npm ci; npm run e2e:install' in web first" }
$env:E2E_BASE_URL = $baseUrl
$env:E2E_ADMIN_EMAIL = $env:Admin__Email
$env:E2E_ADMIN_PASSWORD = $env:Admin__Password
& npm --prefix web run e2e:full
if ($LASTEXITCODE -ne 0) { Fail 'npm run e2e:full failed' }
Write-Host 'Smoke passed.'
