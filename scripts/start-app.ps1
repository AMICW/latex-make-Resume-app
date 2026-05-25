[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

Push-Location $Root
try {
  if (-not (Test-Path -LiteralPath (Join-Path $Root 'node_modules/electron'))) {
    throw 'Electron dependencies are not installed. Run npm install first, or use scripts/package-app.ps1 to install and package.'
  }

  & npm run app:dev
  if ($LASTEXITCODE -ne 0) {
    throw "Desktop app failed with exit code $LASTEXITCODE."
  }
}
finally {
  Pop-Location
}
