[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Id,

  [Parameter(Mandatory = $false)]
  [string]$Name,

  [Parameter(Mandatory = $false)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$FromTemplate = 'classic-blue'
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$SourceDir = Join-Path $Root ("templates/{0}" -f $FromTemplate)
$TargetDir = Join-Path $Root ("templates/{0}" -f $Id)

if (-not (Test-Path -LiteralPath $SourceDir)) {
  throw "Source template not found: $FromTemplate"
}
if (Test-Path -LiteralPath $TargetDir) {
  throw "Template already exists: $Id"
}
if (-not $Name) {
  $Name = $Id
}

Copy-Item -LiteralPath $SourceDir -Destination $TargetDir -Recurse -Force

$TemplateFile = Join-Path $TargetDir 'template.json'
$TemplateConfig = Get-Content -LiteralPath $TemplateFile -Raw -Encoding UTF8 | ConvertFrom-Json
$TemplateConfig.id = $Id
$TemplateConfig.name = $Name
$TemplateConfig.description = "Template copied from $FromTemplate."
$TemplateConfig |
  ConvertTo-Json -Depth 8 |
  Set-Content -LiteralPath $TemplateFile -Encoding UTF8

Write-Host "Created template $Id from $FromTemplate."
