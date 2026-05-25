[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

& (Join-Path $Root 'tests/project-structure.ps1')
& (Join-Path $Root 'tests/app-structure.ps1')
