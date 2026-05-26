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

function Read-Json {
  param([string]$RelativePath)

  Assert-PathExists $RelativePath
  Get-Content -LiteralPath (Join-Path $Root $RelativePath) -Raw -Encoding UTF8 | ConvertFrom-Json
}

Assert-PathExists 'package.json'
Assert-PathExists 'app/main.js'
Assert-PathExists 'app/preload.js'
Assert-PathExists 'app/assets/icon.png'
Assert-PathExists 'app/assets/icon.ico'
Assert-PathExists 'scripts/start-app.ps1'
Assert-PathExists 'scripts/package-app.ps1'
Assert-PathExists 'scripts/import-template.ps1'
Assert-PathExists 'scripts/import-github-template.ps1'
Assert-PathExists 'examples/third-party-assets/main.tex'
Assert-PathExists 'examples/third-party-assets/media/photo.png'

$Package = Read-Json 'package.json'
if ($Package.main -ne 'app/main.js') {
  throw "package.json main must be app/main.js"
}
foreach ($ScriptName in @('app:dev', 'app:dist', 'app:pack', 'check')) {
  if (-not ($Package.scripts.PSObject.Properties.Name -contains $ScriptName)) {
    throw "package.json is missing script '$ScriptName'"
  }
}
if ($Package.build.directories.output -ne 'release') {
  throw "Electron build output must be release/"
}
if ($Package.build.icon -ne 'app/assets/icon') {
  throw "Electron build icon must be app/assets/icon"
}
if (-not ($Package.devDependencies.PSObject.Properties.Name -contains 'electron')) {
  throw 'package.json must declare electron as a devDependency'
}
if (-not ($Package.devDependencies.PSObject.Properties.Name -contains 'electron-builder')) {
  throw 'package.json must declare electron-builder as a devDependency'
}

$Main = Get-Content -LiteralPath (Join-Path $Root 'app/main.js') -Raw -Encoding UTF8
foreach ($RequiredText in @('BrowserWindow', 'startResumeServer', 'ensureWorkspace', 'userData', 'ipcMain.handle', 'ipcHandlersRegistered', 'dialog:open-file', 'dialog:open-directory', 'shell:open-path', 'icon: path.join')) {
  if (-not $Main.Contains($RequiredText)) {
    throw "app/main.js does not contain required text: $RequiredText"
  }
}

$Preload = Get-Content -LiteralPath (Join-Path $Root 'app/preload.js') -Raw -Encoding UTF8
foreach ($RequiredText in @('ipcRenderer', 'chooseFile', 'chooseDirectory', 'openPath')) {
  if (-not $Preload.Contains($RequiredText)) {
    throw "app/preload.js does not contain required text: $RequiredText"
  }
}

$Server = Get-Content -LiteralPath (Join-Path $Root 'ui/server.js') -Raw -Encoding UTF8
foreach ($RequiredText in @('createResumeServer', 'startResumeServer', 'module.exports', 'import-github', 'getResumeContent', 'saveResumeContent', 'photoSource', 'previewResume', '/api/preview', 'pdfUrl', 'safePath.startsWith("dist/")', 'findTemplateEntry', 'fs.rmSync(targetDir')) {
  if (-not $Server.Contains($RequiredText)) {
    throw "ui/server.js does not contain required text: $RequiredText"
  }
}

$UiApp = Get-Content -LiteralPath (Join-Path $Root 'ui/app.js') -Raw -Encoding UTF8
foreach ($RequiredText in @('loadResumeContent', 'saveResumeContent', 'sourceType', 'workflow-step', 'chooseLocalSource', 'choosePhotoSource', 'openDistFolder', 'previewResume', 'schedulePreview', 'previewFrame', 'previewStatus', 'summarizeBuildMessage')) {
  if (-not $UiApp.Contains($RequiredText)) {
    throw "ui/app.js does not contain required text: $RequiredText"
  }
}

$UiHtml = Get-Content -LiteralPath (Join-Path $Root 'ui/index.html') -Raw -Encoding UTF8
foreach ($RequiredText in @('previewPanel', 'previewFrame', 'previewButton', 'openPreviewButton')) {
  if (-not $UiHtml.Contains($RequiredText)) {
    throw "ui/index.html does not contain required preview text: $RequiredText"
  }
}

$UiCss = Get-Content -LiteralPath (Join-Path $Root 'ui/styles.css') -Raw -Encoding UTF8
foreach ($RequiredText in @('.preview-panel', '.preview-frame', '.preview-toolbar')) {
  if (-not $UiCss.Contains($RequiredText)) {
    throw "ui/styles.css does not contain required preview text: $RequiredText"
  }
}

$Build = Get-Content -LiteralPath (Join-Path $Root 'scripts/build.ps1') -Raw -Encoding UTF8
foreach ($RequiredText in @('$StandaloneTemplateDir', '-jobname', 'Push-Location $StandaloneTemplateDir')) {
  if (-not $Build.Contains($RequiredText)) {
    throw "scripts/build.ps1 does not contain required standalone asset handling text: $RequiredText"
  }
}

$ImportTemplate = Get-Content -LiteralPath (Join-Path $Root 'scripts/import-template.ps1') -Raw -Encoding UTF8
foreach ($RequiredText in @('Get-ChildItem -LiteralPath $SourcePath -Force', 'Copy-Item -LiteralPath $_.FullName', "TrimStart('\', '/')", 'Remove-Item -LiteralPath $TargetDir')) {
  if (-not $ImportTemplate.Contains($RequiredText)) {
    throw "scripts/import-template.ps1 does not contain required directory import text: $RequiredText"
  }
}

Write-Host 'App structure checks passed.'
