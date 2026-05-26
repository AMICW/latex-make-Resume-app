[CmdletBinding()]
param(
  [Parameter(Mandatory = $false)]
  [switch]$IncludeRelease,

  [Parameter(Mandatory = $false)]
  [switch]$IncludeDist
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$RootPrefix = $Root.TrimEnd([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

$Targets = @(
  'build',
  'tmp',
  '.cache',
  'test-results',
  'playwright-report'
)

if ($IncludeRelease) {
  $Targets += 'release'
}

if ($IncludeDist) {
  $Targets += 'dist'
}

foreach ($RelativePath in $Targets) {
  $Target = Join-Path $Root $RelativePath
  if (-not (Test-Path -LiteralPath $Target)) {
    continue
  }

  $Resolved = (Resolve-Path -LiteralPath $Target).Path
  if ($Resolved -eq $Root -or -not $Resolved.StartsWith($RootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to remove outside workspace: $Resolved"
  }

  Remove-Item -LiteralPath $Resolved -Recurse -Force
  Write-Host "Removed $RelativePath"
}

Write-Host 'Clean complete.'
