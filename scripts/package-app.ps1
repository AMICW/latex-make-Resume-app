[CmdletBinding()]
param(
  [Parameter(Mandatory = $false)]
  [switch]$SkipInstall,

  [Parameter(Mandatory = $false)]
  [ValidateSet('dist', 'pack')]
  [string]$Mode = 'dist'
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$env:electron_config_cache = Join-Path $Root '.cache/electron'
$env:ELECTRON_BUILDER_CACHE = Join-Path $Root '.cache/electron-builder'
New-Item -ItemType Directory -Force -Path $env:electron_config_cache, $env:ELECTRON_BUILDER_CACHE | Out-Null

Push-Location $Root
try {
  & npm --version | Out-Null

  if (-not $SkipInstall) {
    & npm install
    if ($LASTEXITCODE -ne 0) {
      throw "npm install failed with exit code $LASTEXITCODE."
    }
  }

  & npx install-electron --no
  if ($LASTEXITCODE -ne 0) {
    throw "Electron binary install failed with exit code $LASTEXITCODE."
  }

  & .\scripts\sync-ui-data.ps1
  & npm run check
  if ($LASTEXITCODE -ne 0) {
    throw "npm run check failed with exit code $LASTEXITCODE."
  }

  if ($Mode -eq 'pack') {
    & npm run app:pack
  }
  else {
    & npm run app:dist
  }
  if ($LASTEXITCODE -ne 0) {
    throw "App package failed with exit code $LASTEXITCODE."
  }
}
finally {
  Pop-Location
}
