[CmdletBinding()]
param(
  [Parameter(Mandatory = $false)]
  [int]$Port = 8765,

  [Parameter(Mandatory = $false)]
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Node = Get-Command node -ErrorAction SilentlyContinue

if (-not $Node) {
  throw 'Node.js was not found. Install Node.js or open ui/index.html directly for static preview mode.'
}

& (Join-Path $PSScriptRoot 'sync-ui-data.ps1') | Out-Null

$Url = "http://127.0.0.1:$Port/"
if (-not $NoBrowser) {
  Start-Process $Url -WindowStyle Hidden
}

& $Node.Source (Join-Path $Root 'ui/server.js') '--port' $Port
