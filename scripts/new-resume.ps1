[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Id,

  [Parameter(Mandatory = $false)]
  [string]$Title,

  [Parameter(Mandatory = $false)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Template = 'classic-blue',

  [Parameter(Mandatory = $false)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Language = 'zh',

  [Parameter(Mandatory = $false)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$SourceResume
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

function Read-JsonFile {
  param([string]$Path)
  Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
}

$TemplateDir = Join-Path $Root ("templates/{0}" -f $Template)
$TemplateFile = Join-Path $TemplateDir 'template.json'
if (-not (Test-Path -LiteralPath $TemplateFile)) {
  throw "Template not found: $Template"
}
$TemplateConfig = Read-JsonFile $TemplateFile
$TemplateMode = if ($TemplateConfig.mode) { $TemplateConfig.mode } else { 'content' }

$ResumeDir = Join-Path $Root ("resumes/{0}" -f $Id)
if (Test-Path -LiteralPath $ResumeDir) {
  throw "Resume already exists: $Id"
}

$ContentDir = Join-Path $ResumeDir ("content/{0}" -f $Language)
if ($TemplateMode -eq 'content') {
  New-Item -ItemType Directory -Force -Path $ContentDir | Out-Null

  if ($SourceResume) {
    $SourceResumeFile = Join-Path $Root ("resumes/{0}/resume.json" -f $SourceResume)
    if (-not (Test-Path -LiteralPath $SourceResumeFile)) {
      throw "Source resume not found: $SourceResume"
    }

    $SourceConfig = Read-JsonFile $SourceResumeFile
    $SourceContentDir = Join-Path $Root $SourceConfig.contentDir
  }
  else {
    $SourceContentDir = Join-Path $TemplateDir ("sample-content/{0}" -f $Language)
  }

  if (-not (Test-Path -LiteralPath $SourceContentDir)) {
    throw "Content source not found: $SourceContentDir"
  }

  Get-ChildItem -LiteralPath $SourceContentDir -Force |
    Copy-Item -Destination $ContentDir -Recurse -Force
}
else {
  New-Item -ItemType Directory -Force -Path $ResumeDir | Out-Null
}

if (-not $Title) {
  $Title = $Id
}

$ResumeConfig = [ordered]@{
  id = $Id
  title = $Title
  template = $Template
  language = $Language
  contentDir = ("resumes/{0}/content/{1}" -f $Id, $Language)
  outputName = ("resume-{0}.pdf" -f $Id)
}

$ResumeConfig |
  ConvertTo-Json -Depth 8 |
  Set-Content -LiteralPath (Join-Path $ResumeDir 'resume.json') -Encoding UTF8

Write-Host "Created resume $Id from template $Template."
