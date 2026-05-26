[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

function Assert-PathExists {
  param([string]$RelativePath)

  $Path = Join-Path $Root $RelativePath
  if (-not (Test-Path -LiteralPath $Path)) {
    throw "Missing required path: $RelativePath"
  }
}

function Read-ProjectJson {
  param([string]$RelativePath)

  Assert-PathExists $RelativePath
  Get-Content -LiteralPath (Join-Path $Root $RelativePath) -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Assert-JsonProperty {
  param(
    [object]$Object,
    [string]$PropertyName,
    [string]$Context
  )

  if (-not ($Object.PSObject.Properties.Name -contains $PropertyName)) {
    throw "$Context is missing JSON property '$PropertyName'"
  }
}

Assert-PathExists 'templates/classic-blue/template.json'
Assert-PathExists 'templates/classic-blue/main.tex'
Assert-PathExists 'templates/classic-blue/preview.svg'
Assert-PathExists 'templates/classic-blue/sample-content/zh/header.tex'
Assert-PathExists 'examples/third-party-simple/resume.tex'
Assert-PathExists 'README.md'
Assert-PathExists '.gitattributes'
Assert-PathExists '.github/workflows/check.yml'
Assert-PathExists 'docs/github-release-checklist.md'
Assert-PathExists 'docs/project-structure.md'
Assert-PathExists 'docs/development.md'
Assert-PathExists 'docs/images/readme/workbench-preview.png'
Assert-PathExists 'docs/images/readme/workflow.svg'
Assert-PathExists 'docs/images/readme/architecture.svg'
Assert-PathExists '.github/pull_request_template.md'

$Template = Read-ProjectJson 'templates/classic-blue/template.json'
foreach ($Property in @('id', 'name', 'engine', 'entry', 'mode', 'preview', 'contentSections')) {
  Assert-JsonProperty $Template $Property 'templates/classic-blue/template.json'
}
if ($Template.id -ne 'classic-blue') {
  throw "Expected classic-blue template id, got '$($Template.id)'"
}
if ($Template.mode -ne 'content') {
  throw "classic-blue template must be content mode"
}

Assert-PathExists 'templates/imported-simple-demo/template.json'
Assert-PathExists 'templates/imported-simple-demo/main.tex'

$ImportedTemplate = Read-ProjectJson 'templates/imported-simple-demo/template.json'
if ($ImportedTemplate.mode -ne 'standalone') {
  throw "imported-simple-demo template must be standalone mode"
}

Assert-PathExists 'resumes/michengwen-transport/resume.json'
Assert-PathExists 'resumes/michengwen-transport/content/zh/header.tex'
Assert-PathExists 'resumes/michengwen-general/resume.json'
Assert-PathExists 'resumes/imported-simple-demo/resume.json'

$Resume = Read-ProjectJson 'resumes/michengwen-transport/resume.json'
foreach ($Property in @('id', 'title', 'template', 'language', 'contentDir', 'outputName')) {
  Assert-JsonProperty $Resume $Property 'resumes/michengwen-transport/resume.json'
}
if ($Resume.template -ne 'classic-blue') {
  throw "Expected default resume to use classic-blue, got '$($Resume.template)'"
}
Assert-PathExists ("templates/{0}/template.json" -f $Resume.template)
Assert-PathExists $Resume.contentDir

Assert-PathExists 'scripts/build.ps1'
Assert-PathExists 'scripts/new-resume.ps1'
Assert-PathExists 'scripts/new-template.ps1'
Assert-PathExists 'scripts/import-template.ps1'
Assert-PathExists 'scripts/start-ui.ps1'
Assert-PathExists 'scripts/sync-ui-data.ps1'
Assert-PathExists 'scripts/doctor.ps1'
Assert-PathExists 'scripts/clean.ps1'

$BuildScript = Get-Content -LiteralPath (Join-Path $Root 'scripts/build.ps1') -Raw -Encoding UTF8
foreach ($RequiredText in @('$Resume', '$Template', 'template.json', 'resume.json')) {
  if (-not $BuildScript.Contains($RequiredText)) {
    throw "scripts/build.ps1 does not contain required text: $RequiredText"
  }
}

Assert-PathExists 'ui/index.html'
Assert-PathExists 'ui/styles.css'
Assert-PathExists 'ui/app.js'
Assert-PathExists 'ui/server.js'
Assert-PathExists 'ui/catalog.js'

$CatalogScript = Get-Content -LiteralPath (Join-Path $Root 'ui/catalog.js') -Raw -Encoding UTF8
if (-not $CatalogScript.Contains('window.ResumeCatalog')) {
  throw 'ui/catalog.js must define window.ResumeCatalog'
}
if (-not $CatalogScript.Contains('classic-blue')) {
  throw 'ui/catalog.js must include the classic-blue template'
}
if (-not $CatalogScript.Contains('imported-simple-demo')) {
  throw 'ui/catalog.js must include the imported-simple-demo template'
}

$Readme = Get-Content -LiteralPath (Join-Path $Root 'README.md') -Raw -Encoding UTF8
foreach ($RequiredText in @('LaTeX Resume Studio', '#english', '## English', 'docs/images/readme/workbench-preview.png', 'docs/github-release-checklist.md')) {
  if (-not $Readme.Contains($RequiredText)) {
    throw "README.md does not contain required text: $RequiredText"
  }
}

$Workflow = Get-Content -LiteralPath (Join-Path $Root '.github/workflows/check.yml') -Raw -Encoding UTF8
foreach ($RequiredText in @('actions/checkout@v4', 'actions/setup-node@v4', 'npm ci', 'npm test', 'npm run check')) {
  if (-not $Workflow.Contains($RequiredText)) {
    throw ".github/workflows/check.yml does not contain required text: $RequiredText"
  }
}

$Package = Read-ProjectJson 'package.json'
foreach ($ScriptName in @('test', 'doctor', 'check', 'app:dev', 'app:dist')) {
  if (-not ($Package.scripts.PSObject.Properties.Name -contains $ScriptName)) {
    throw "package.json is missing script '$ScriptName'"
  }
}

Write-Host 'Project structure checks passed.'
