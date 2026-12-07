param(
  [string]$LaragonPath = "C:\laragon\laragon.exe",
  [switch]$FromLaragon,
  [ValidateRange(1, 3600)]
  [int]$ServiceTimeoutSeconds = 120
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$logDirectory = Join-Path $projectRoot "logs"
$logPath = Join-Path $logDirectory "startup.log"
$supervisorPath = Join-Path $PSScriptRoot "start-local.ps1"
$powershellPath = Join-Path $PSHOME "powershell.exe"
$frontendPort = 8443
$backendPort = 3101

New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null

function Write-StartupLog {
  param([string]$Message)

  Add-Content -Path $logPath -Value "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message"
}

function Test-HttpService {
  param(
    [int]$Port,
    [string]$Path
  )

  $response = $null
  try {
    $request = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:$Port$Path")
    $request.Timeout = 2000
    $response = $request.GetResponse()
    return $response.StatusCode -eq [System.Net.HttpStatusCode]::OK
  } catch {
    return $false
  } finally {
    if ($response) {
      $response.Close()
    }
  }
}

try {
  $LaragonPath = [System.IO.Path]::GetFullPath($LaragonPath)
  if (-not (Test-Path -LiteralPath $LaragonPath -PathType Leaf)) {
    throw "Laragon executable not found: $LaragonPath"
  }

  if ($FromLaragon) {
    Write-StartupLog "Launcher started by Laragon."
  } else {
    $laragonProcess = Get-Process -Name "laragon" -ErrorAction SilentlyContinue |
      Where-Object {
        try {
          [string]::Equals(
            $_.Path,
            $LaragonPath,
            [System.StringComparison]::OrdinalIgnoreCase
          )
        } catch {
          $false
        }
      } |
      Select-Object -First 1

    if ($laragonProcess) {
      Write-StartupLog "Laragon is already running."
    } else {
      Start-Process `
        -FilePath $LaragonPath `
        -WorkingDirectory (Split-Path -Parent $LaragonPath) | Out-Null
      Write-StartupLog "Started Laragon."
    }
  }

  $arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$supervisorPath`""
  Start-Process `
    -FilePath $powershellPath `
    -ArgumentList $arguments `
    -WorkingDirectory $projectRoot `
    -WindowStyle Hidden | Out-Null

  if ($FromLaragon) {
    Write-StartupLog "Service supervisor launched; frontend and API are starting in the background."
    exit 0
  }

  $serviceDeadline = (Get-Date).AddSeconds($ServiceTimeoutSeconds)
  while (
    (-not (Test-HttpService -Port $frontendPort -Path "/") -or
      -not (Test-HttpService -Port $backendPort -Path "/health")) -and
    (Get-Date) -lt $serviceDeadline
  ) {
    Start-Sleep -Seconds 2
  }

  if (
    -not (Test-HttpService -Port $frontendPort -Path "/") -or
    -not (Test-HttpService -Port $backendPort -Path "/health")
  ) {
    throw "Frontend or API did not become available within $ServiceTimeoutSeconds seconds. See logs."
  }

  Write-StartupLog "Hertz Car Manager is ready."
  Write-Host "Hertz Car Manager is ready: http://localhost:$frontendPort"
} catch {
  Write-StartupLog "Launcher error: $($_.Exception.Message)"
  Write-Error $_.Exception.Message
  exit 1
}
