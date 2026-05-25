[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Source,

  [Parameter(Mandatory = $false)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Id,

  [Parameter(Mandatory = $false)]
  [string]$Name
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$SourcePath = (Resolve-Path $Source).Path

if (-not $Id) {
  $Id = [System.IO.Path]::GetFileNameWithoutExtension($SourcePath)
}
if (-not $Name) {
  $Name = $Id
}

$TargetDir = Join-Path $Root ("templates/{0}" -f $Id)
if (Test-Path -LiteralPath $TargetDir) {
  throw "Template already exists: $Id"
}

New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

try {
  if ((Get-Item -LiteralPath $SourcePath).PSIsContainer) {
    Get-ChildItem -LiteralPath $SourcePath -Force | ForEach-Object {
      Copy-Item -LiteralPath $_.FullName -Destination $TargetDir -Recurse -Force
    }
    $EntryCandidate = Get-ChildItem -LiteralPath $TargetDir -Filter '*.tex' -File | Sort-Object Name | Select-Object -First 1
    if (-not $EntryCandidate) {
      $EntryCandidate = Get-ChildItem -LiteralPath $TargetDir -Filter '*.tex' -File -Recurse | Sort-Object FullName | Select-Object -First 1
    }
  }
  else {
    if ([System.IO.Path]::GetExtension($SourcePath) -ne '.tex') {
      throw 'Single-file imports must be .tex files. For other assets, import a template directory.'
    }
    Copy-Item -LiteralPath $SourcePath -Destination (Join-Path $TargetDir 'main.tex') -Force
    $EntryCandidate = Get-Item -LiteralPath (Join-Path $TargetDir 'main.tex')
  }

  $TemplateFile = Join-Path $TargetDir 'template.json'
  if (Test-Path -LiteralPath $TemplateFile) {
    $TemplateConfig = Get-Content -LiteralPath $TemplateFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $TemplateConfig.id = $Id
    if ($Name) {
      $TemplateConfig.name = $Name
    }
  }
  else {
    if (-not $EntryCandidate) {
      throw 'Imported template does not contain a .tex entry file.'
    }

    $Entry = $EntryCandidate.FullName.Substring($TargetDir.Length).TrimStart('\', '/').Replace('\', '/')
    $TemplateConfig = [ordered]@{
      id = $Id
      name = $Name
      description = 'Imported third-party LaTeX resume template.'
      engine = 'xelatex'
      entry = $Entry
      mode = 'standalone'
      preview = 'preview.svg'
      language = 'unknown'
      contentSections = @()
      defaultOutputName = "resume-$Id"
    }
  }

  $TemplateConfig |
    ConvertTo-Json -Depth 8 |
    Set-Content -LiteralPath $TemplateFile -Encoding UTF8

  $PreviewFile = Join-Path $TargetDir 'preview.svg'
  if (-not (Test-Path -LiteralPath $PreviewFile)) {
    @'
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="900" viewBox="0 0 640 900" role="img" aria-label="Imported template preview">
  <rect width="640" height="900" fill="#f6f8fb"/>
  <rect x="56" y="48" width="528" height="804" rx="10" fill="#fff" stroke="#cfd8e3"/>
  <text x="96" y="128" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#263238">Imported Template</text>
  <rect x="96" y="182" width="448" height="14" rx="2" fill="#607d8b"/>
  <rect x="96" y="236" width="448" height="10" rx="2" fill="#90a4ae"/>
  <rect x="96" y="270" width="392" height="10" rx="2" fill="#90a4ae"/>
  <rect x="96" y="340" width="448" height="14" rx="2" fill="#607d8b"/>
  <rect x="96" y="394" width="428" height="10" rx="2" fill="#90a4ae"/>
  <rect x="96" y="428" width="360" height="10" rx="2" fill="#90a4ae"/>
</svg>
'@ | Set-Content -LiteralPath $PreviewFile -Encoding UTF8
  }

  Write-Host "Imported template $Id."
}
catch {
  Remove-Item -LiteralPath $TargetDir -Recurse -Force -ErrorAction SilentlyContinue
  throw
}
