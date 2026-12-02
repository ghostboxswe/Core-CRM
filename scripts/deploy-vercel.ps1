# Deploy CoreSupport CRM to Vercel (run from web/ folder)
# Prerequisites: npx vercel login (once)

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host "CoreSupport CRM - Vercel deploy" -ForegroundColor Cyan

if (-not (Test-Path ".env.local")) {
  Write-Error ".env.local not found. Copy .env.example and fill in Supabase keys first."
}

$envVars = @{}
Get-Content ".env.local" | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -match '^\s*$') { return }
  if ($_ -match '^([^=]+)=(.*)$') {
    $key = $matches[1].Trim()
    $val = $matches[2].Trim()
    if ($key -notmatch '^SUPABASE_DB_PASSWORD$') {
      $envVars[$key] = $val
    }
  }
}

$required = @(
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY"
)
foreach ($key in $required) {
  if (-not $envVars.ContainsKey($key) -or [string]::IsNullOrWhiteSpace($envVars[$key])) {
    Write-Error "Missing required env var in .env.local: $key"
  }
}

Write-Host ""
Write-Host "Checking Vercel login..." -ForegroundColor Yellow
npx vercel whoami
if ($LASTEXITCODE -ne 0) {
  Write-Host "Run: npx vercel login" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "Linking project..." -ForegroundColor Yellow
npx vercel link --yes --project coresupport-crm 2>$null
if ($LASTEXITCODE -ne 0) {
  npx vercel link --yes
}

Write-Host ""
Write-Host "Uploading environment variables to Vercel (production)..." -ForegroundColor Yellow
foreach ($entry in $envVars.GetEnumerator()) {
  $key = $entry.Key
  $val = $entry.Value
  Write-Host "  -> $key"
  npx vercel env add $key production --value $val --force --yes
}

Write-Host ""
Write-Host "Deploying to production..." -ForegroundColor Yellow
npx vercel deploy --prod --yes

Write-Host ""
Write-Host "Done. Next steps:" -ForegroundColor Green
Write-Host "1. Copy your production URL from the output above"
Write-Host "2. Supabase Dashboard - Authentication - URL Configuration"
Write-Host "   Site URL: https://YOUR-APP.vercel.app"
Write-Host "   Redirect URLs: https://YOUR-APP.vercel.app/**"
Write-Host "   Redirect URLs: https://YOUR-APP.vercel.app/auth/callback"
Write-Host "3. Optional: set NEXT_PUBLIC_APP_URL to your production URL in Vercel env vars"
Write-Host "4. Test login at your production URL"
