[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Checks = New-Object System.Collections.Generic.List[object]

function Add-Check {
  param(
    [string]$Name,
    [bool]$Ok,
    [string]$Detail
  )

  $Checks.Add([PSCustomObject]@{
    Check = $Name
    Ok = $Ok
    Detail = $Detail
  }) | Out-Null
}

function Test-CommandExists {
  param([string]$Name)

  $Command = Get-Command $Name -ErrorAction SilentlyContinue
  if ($Command) {
    Add-Check $Name $true $Command.Source
  }
  else {
    Add-Check $Name $false 'Not found on PATH'
  }
}

Test-CommandExists 'node'
Test-CommandExists 'npm'
Test-CommandExists 'xelatex'
Test-CommandExists 'git'

foreach ($Path in @(
  'package.json',
  'app/main.js',
  'ui/server.js',
  'templates/classic-blue/template.json',
  'resumes/michengwen-transport/resume.json',
  'scripts/build.ps1'
)) {
  $FullPath = Join-Path $Root $Path
  Add-Check $Path (Test-Path -LiteralPath $FullPath) $FullPath
}

$Checks | Format-Table -AutoSize

if ($Checks.Where({ -not $_.Ok }).Count -gt 0) {
  throw 'Environment check failed. See failed rows above.'
}

Write-Host 'Environment check passed.'
