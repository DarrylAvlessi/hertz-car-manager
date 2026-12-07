param(
  [string]$LaragonPath = "C:\laragon\laragon.exe"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$launcherPath = Join-Path $PSScriptRoot "start-with-laragon.ps1"
$laragonRoot = Split-Path -Parent $LaragonPath
$procfilePath = Join-Path $laragonRoot "usr\Procfile"
$legacyTaskName = "Hertz Car Manager Local"
$powershellPath = Join-Path $PSHOME "powershell.exe"
$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktopPath "Hertz Car Manager avec Laragon.lnk"

if (-not (Test-Path -LiteralPath $laragonPath -PathType Leaf)) {
  throw "Laragon executable not found: $laragonPath. Update the path in this installer."
}

if (-not (Test-Path -LiteralPath $procfilePath -PathType Leaf)) {
  throw "Laragon Procfile not found: $procfilePath."
}

$procfileEntry = "Hertz Car Manager: autorun powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launcherPath`" -LaragonPath `"$laragonPath`" -FromLaragon PWD=`"$projectRoot`""
$existingProcfileEntries = @(
  Get-Content -LiteralPath $procfilePath |
    Where-Object { $_ -match '^\s*Hertz Car Manager:\s*autorun\b' }
)

if ($existingProcfileEntries.Count -eq 0) {
  Add-Content -LiteralPath $procfilePath -Value $procfileEntry -Encoding UTF8
  Write-Output "Configured Laragon startup command in $procfilePath."
} elseif ($existingProcfileEntries.Count -eq 1 -and $existingProcfileEntries[0] -eq $procfileEntry) {
  Write-Output "Laragon startup command is already configured."
} else {
  throw "A different Hertz Car Manager autorun entry already exists in $procfilePath."
}

$legacyTask = Get-ScheduledTask -TaskName $legacyTaskName -ErrorAction SilentlyContinue
if ($legacyTask) {
  if ($legacyTask.State -eq "Running") {
    Stop-ScheduledTask -TaskName $legacyTaskName

    $stopDeadline = (Get-Date).AddSeconds(15)
    do {
      Start-Sleep -Seconds 1
      $legacyTask = Get-ScheduledTask -TaskName $legacyTaskName -ErrorAction SilentlyContinue
    } while ($legacyTask -and $legacyTask.State -eq "Running" -and (Get-Date) -lt $stopDeadline)

    if ($legacyTask -and $legacyTask.State -eq "Running") {
      throw "Could not stop the legacy task '$legacyTaskName'."
    }
  }

  Unregister-ScheduledTask -TaskName $legacyTaskName -Confirm:$false
  Write-Output "Removed the legacy logon task '$legacyTaskName'."
}

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $powershellPath
$shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$launcherPath`" -LaragonPath `"$laragonPath`""
$shortcut.WorkingDirectory = $projectRoot
$shortcut.Description = "Starts Laragon, waits for MySQL, and launches Hertz Car Manager."
$shortcut.IconLocation = "$laragonPath,0"
$shortcut.WindowStyle = 1
$shortcut.Save()

Write-Output "Created shortcut: $shortcutPath"
Write-Output "Laragon will now launch Hertz Car Manager automatically when it starts."
