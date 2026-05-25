[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$UiDir = Join-Path $Root 'ui'
New-Item -ItemType Directory -Force -Path $UiDir | Out-Null

function Read-JsonFile {
  param([string]$Path)
  Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
}

$Templates = @()
foreach ($File in Get-ChildItem -LiteralPath (Join-Path $Root 'templates') -Filter 'template.json' -Recurse -File -ErrorAction SilentlyContinue) {
  $Config = Read-JsonFile $File.FullName
  $TemplateDir = Split-Path $File.FullName -Parent
  $RelativeDir = $TemplateDir.Substring($Root.Length + 1).Replace('\', '/')
  $Templates += [ordered]@{
    id = $Config.id
    name = $Config.name
    description = $Config.description
    engine = $Config.engine
    entry = $Config.entry
    mode = $Config.mode
    language = $Config.language
    preview = ("../{0}/{1}" -f $RelativeDir, $Config.preview)
    contentSections = @($Config.contentSections)
  }
}

$Resumes = @()
foreach ($File in Get-ChildItem -LiteralPath (Join-Path $Root 'resumes') -Filter 'resume.json' -Recurse -File -ErrorAction SilentlyContinue) {
  $Config = Read-JsonFile $File.FullName
  $Resumes += [ordered]@{
    id = $Config.id
    title = $Config.title
    template = $Config.template
    language = $Config.language
    contentDir = $Config.contentDir
    outputName = $Config.outputName
  }
}

$Catalog = [ordered]@{
  generatedAt = (Get-Date).ToString('s')
  templates = $Templates
  resumes = $Resumes
}

$Json = $Catalog | ConvertTo-Json -Depth 12
$Script = "window.ResumeCatalog = $Json;"
Set-Content -LiteralPath (Join-Path $UiDir 'catalog.js') -Value $Script -Encoding UTF8
Write-Host 'Synced ui/catalog.js.'
