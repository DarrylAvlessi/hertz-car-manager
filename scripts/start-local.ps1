$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$logDirectory = Join-Path $projectRoot "logs"
$logPath = Join-Path $logDirectory "startup.log"
$frontendPort = 8443
$backendPort = 3101
$mysqlPort = 3306
$serverEnvPath = Join-Path $projectRoot "server\.env"

New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null

function Write-StartupLog {
  param([string]$Message)

  Add-Content -Path $logPath -Value "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message"
}

if (Test-Path $serverEnvPath) {
  $dbPortSetting = Get-Content $serverEnvPath |
    Where-Object { $_ -match '^\s*DB_PORT\s*=' } |
    Select-Object -Last 1

  if ($dbPortSetting) {
    if ($dbPortSetting -notmatch '^\s*DB_PORT\s*=\s*"?(\d+)"?\s*(?:#.*)?$') {
      throw "DB_PORT in server/.env must be a valid port number."
    }

    $mysqlPort = [int]$matches[1]
    if ($mysqlPort -lt 1 -or $mysqlPort -gt 65535) {
      throw "DB_PORT in server/.env must be between 1 and 65535."
    }
  }
}

function Test-PortListening {
  param([int]$Port)

  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $connection = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    $waitHandle = $connection.AsyncWaitHandle
    try {
      if (-not $waitHandle.WaitOne(500)) {
        return $false
      }

      $client.EndConnect($connection)
      return $true
    } finally {
      $waitHandle.Close()
    }
  } catch {
    return $false
  } finally {
    $client.Close()
  }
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

function Start-LocalService {
  param(
    [string]$Name,
    [int]$Port,
    [string]$HealthPath,
    [string]$Command,
    [string]$OutputLog,
    [string]$ErrorLog
  )

  if (Test-HttpService -Port $Port -Path $HealthPath) {
    if ($script:serviceStartTimes.ContainsKey($Name)) {
      Write-StartupLog "$Name is ready on port $Port."
      $script:serviceStartTimes.Remove($Name)
      $script:serviceReady[$Name] = $true
    } elseif (-not $script:serviceReady.ContainsKey($Name) -or -not $script:serviceReady[$Name]) {
      Write-StartupLog "$Name is already available on port $Port."
      $script:serviceReady[$Name] = $true
    }

    return
  }

  if ($script:serviceStartTimes.ContainsKey($Name)) {
    if ((Get-Date) -lt $script:serviceStartTimes[$Name].AddSeconds(60)) {
      return
    }

    Write-StartupLog "ERROR: $Name did not become available on port $Port within 60 seconds."
    $script:serviceStartTimes.Remove($Name)
  }

  if (Test-PortListening -Port $Port) {
    if (
      -not $script:portWarningTimes.ContainsKey($Port) -or
      (Get-Date) -ge $script:portWarningTimes[$Port].AddSeconds(30)
    ) {
      Write-StartupLog "ERROR: port $Port is occupied; $Name was not started."
      $script:portWarningTimes[$Port] = Get-Date
    }

    return
  }

  Start-Process `
    -FilePath $script:npmPath `
    -ArgumentList $Command `
    -WorkingDirectory $projectRoot `
    -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logDirectory $OutputLog) `
    -RedirectStandardError (Join-Path $logDirectory $ErrorLog) | Out-Null

  $script:serviceStartTimes[$Name] = Get-Date
  $script:serviceReady[$Name] = $false
  Write-StartupLog "Starting $Name on port $Port."
}

try {
  $supervisorMutex = New-Object -TypeName System.Threading.Mutex -ArgumentList $false, "Local\HertzCarManagerSupervisor"
  $ownsSupervisorMutex = $false

  try {
    $ownsSupervisorMutex = $supervisorMutex.WaitOne(0)
  } catch [System.Threading.AbandonedMutexException] {
    $ownsSupervisorMutex = $true
  }

  if (-not $ownsSupervisorMutex) {
    Write-StartupLog "Another service supervisor is already running."
    exit 0
  }

  $compatibleNodeVersions = @()
  foreach ($nodeCommand in (Get-Command "node.exe" -CommandType Application -All -ErrorAction Stop)) {
    $versionOutput = & $nodeCommand.Source --version
    if ($versionOutput -match '^v(\d+)\.(\d+)\.(\d+)') {
      $nodeMajor = [int]$matches[1]
      if ($nodeMajor -ge 22) {
        $nodeMinor = [int]$matches[2]
        $nodePatch = [int]$matches[3]
        $nodeDirectory = Split-Path -Parent $nodeCommand.Source
        $npmPath = Join-Path $nodeDirectory "npm.cmd"

        if (Test-Path -LiteralPath $npmPath -PathType Leaf) {
          $compatibleNodeVersions += [PSCustomObject]@{
            Major     = $nodeMajor
            Minor     = $nodeMinor
            Patch     = $nodePatch
            NodePath  = $nodeCommand.Source
            NodeDir   = $nodeDirectory
            NpmPath   = $npmPath
            Version   = $versionOutput
          }
        }
      }
    }
  }

  $nodeInstallation = $compatibleNodeVersions |
    Sort-Object Major, Minor, Patch -Descending |
    Select-Object -First 1

  if (-not $nodeInstallation) {
    throw "Node.js 22 or later with npm.cmd was not found on PATH."
  }

  $env:Path = "$($nodeInstallation.NodeDir);$env:Path"
  $script:npmPath = $nodeInstallation.NpmPath
  Write-StartupLog "Using Node.js $($nodeInstallation.Version) from $($nodeInstallation.NodeDir)."

  $script:serviceStartTimes = @{}
  $script:portWarningTimes = @{}
  $script:serviceReady = @{}
  $nextMysqlLog = [DateTime]::MinValue
  while ($true) {
    try {
      Start-LocalService `
        -Name "Frontend Vite" `
        -Port $frontendPort `
        -HealthPath "/" `
        -Command "run dev -- --host 127.0.0.1" `
        -OutputLog "frontend.stdout.log" `
        -ErrorLog "frontend.stderr.log"

      if (Test-PortListening -Port $mysqlPort) {
        if ($nextMysqlLog -ne [DateTime]::MinValue) {
          Write-StartupLog "MySQL is available on port $mysqlPort."
          $nextMysqlLog = [DateTime]::MinValue
        }

        Start-LocalService `
          -Name "API Hertz" `
          -Port $backendPort `
          -HealthPath "/health" `
          -Command "run server:dev" `
          -OutputLog "backend.stdout.log" `
          -ErrorLog "backend.stderr.log"
      } else {
        if ((Get-Date) -ge $nextMysqlLog) {
          Write-StartupLog "Waiting for MySQL on port $mysqlPort before starting the API."
          $nextMysqlLog = (Get-Date).AddSeconds(30)
        }
      }
    } catch {
      Write-StartupLog "Service supervision error: $($_.Exception.Message)"
    }

    Start-Sleep -Seconds 2
  }
} catch {
  Write-StartupLog "Startup error: $($_.Exception.Message)"
  exit 1
} finally {
  if ($ownsSupervisorMutex) {
    $supervisorMutex.ReleaseMutex()
  }

  if ($supervisorMutex) {
    $supervisorMutex.Dispose()
  }
}
