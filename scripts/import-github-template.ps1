[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Repository,

  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[A-Za-z0-9_-]+$')]
  [string]$Id,

  [Parameter(Mandatory = $false)]
  [string]$Name,

  [Parameter(Mandatory = $false)]
  [string]$Subdirectory = ''
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Git = Get-Command git -ErrorAction SilentlyContinue
if (-not $Git) {
  throw 'git was not found. Install Git or import a local template directory instead.'
}

if ($Repository -notmatch '^https://github\.com/.+/.+(\.git)?$') {
  throw 'Repository must be an https://github.com/<owner>/<repo> URL.'
}

if (-not $Name) {
  $Name = $Id
}

$TempRoot = Join-Path $Root 'tmp/github-imports'
$CloneDir = Join-Path $TempRoot ("{0}-{1}" -f $Id, [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null

try {
  & $Git.Source clone --depth 1 $Repository $CloneDir
  if ($LASTEXITCODE -ne 0) {
    throw "git clone failed with exit code $LASTEXITCODE."
  }

  $Source = if ($Subdirectory) { Join-Path $CloneDir $Subdirectory } else { $CloneDir }
  & (Join-Path $PSScriptRoot 'import-template.ps1') -Source $Source -Id $Id -Name $Name
}
finally {
  if (Test-Path -LiteralPath $CloneDir) {
    Remove-Item -LiteralPath $CloneDir -Recurse -Force
  }
}
