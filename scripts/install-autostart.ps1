$ErrorActionPreference = "Stop"

Write-Output "This legacy installer now creates the Laragon launcher shortcut."
& (Join-Path $PSScriptRoot "install-laragon-launcher.ps1")
