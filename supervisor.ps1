$ErrorActionPreference = 'Stop'

$Project = 'C:\Users\yeyhc\.dclaude\project\default\zzurvanaes'
$Python = Join-Path $Project '.venv\Scripts\python.exe'
$Cloudflared = 'C:\Users\yeyhc\.cloudflared\cloudflared.exe'
$CloudflaredConfig = 'C:\Users\yeyhc\.cloudflared\config.yml'
$LogDir = Join-Path $Project 'logs'
$null = New-Item -ItemType Directory -Force -Path $LogDir

function Write-SupervisorLog([string]$Message) {
    $line = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '  ' + $Message
    Add-Content -Path (Join-Path $LogDir 'supervisor.log') -Value $line -Encoding UTF8
}

$mutex = New-Object System.Threading.Mutex($false, 'Local\ZzurvanaesSiteSupervisor')
$owned = $false
try {
    $owned = $mutex.WaitOne(0)
} catch [System.Threading.AbandonedMutexException] {
    $owned = $true
}
if (-not $owned) {
    Write-SupervisorLog 'Another supervisor is already running; exiting.'
    exit 0
}

$server = $null
$tunnel = $null

function Test-PortListening([int]$Port) {
    try {
        return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop)
    } catch {
        return $false
    }
}

function Start-Server {
    try {
        if (Test-PortListening 8080) {
            Write-SupervisorLog 'Port 8080 already has a listener; not starting a second server.'
            return $null
        }
        Write-SupervisorLog 'Starting FastAPI server...'
        $p = Start-Process -FilePath $Python -ArgumentList @('-m', 'uvicorn', 'app:app', '--host', '127.0.0.1', '--port', '8080') -WorkingDirectory $Project -RedirectStandardOutput (Join-Path $LogDir 'server.out.log') -RedirectStandardError (Join-Path $LogDir 'server.err.log') -WindowStyle Hidden -PassThru
        Write-SupervisorLog ('Server PID ' + $p.Id)
        return $p
    } catch {
        Write-SupervisorLog ('Server start failed: ' + $_.Exception.Message)
        return $null
    }
}

function Find-TunnelProcess {
    try {
        $escaped = [regex]::Escape($CloudflaredConfig)
        return Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'" -ErrorAction Stop |
            Where-Object {
                $_.ExecutablePath -eq $Cloudflared -and
                ($_.CommandLine -match 'zzurvanaes' -or $_.CommandLine -match $escaped)
            } |
            Select-Object -First 1
    } catch {
        return $null
    }
}

function Start-Tunnel {
    try {
        $existing = Find-TunnelProcess
        if ($existing) {
            Write-SupervisorLog ('Existing zzurvanaes tunnel process PID ' + $existing.ProcessId + '; not starting another.')
            return (Get-Process -Id $existing.ProcessId -ErrorAction SilentlyContinue)
        }
        Write-SupervisorLog 'Starting cloudflared tunnel...'
        $p = Start-Process -FilePath $Cloudflared -ArgumentList @('tunnel', '--config', $CloudflaredConfig, 'run') -WorkingDirectory $Project -RedirectStandardOutput (Join-Path $LogDir 'cloudflared.out.log') -RedirectStandardError (Join-Path $LogDir 'cloudflared.err.log') -WindowStyle Hidden -PassThru
        Write-SupervisorLog ('Cloudflared PID ' + $p.Id)
        return $p
    } catch {
        Write-SupervisorLog ('Tunnel start failed: ' + $_.Exception.Message)
        return $null
    }
}

Write-SupervisorLog 'Supervisor started.'
$server = Start-Server
$tunnel = Start-Tunnel

try {
    while ($true) {
        Start-Sleep -Seconds 10

        if ($server -and $server.HasExited) {
            Write-SupervisorLog ('Server exited with code ' + $server.ExitCode + '; restarting.')
            Start-Sleep -Seconds 5
            $server = Start-Server
        }

        if (-not $server -and -not (Test-PortListening 8080)) {
            Start-Sleep -Seconds 5
            $server = Start-Server
        }

        if ($tunnel -and $tunnel.HasExited) {
            Write-SupervisorLog ('Tunnel exited with code ' + $tunnel.ExitCode + '; restarting.')
            Start-Sleep -Seconds 5
            $tunnel = Start-Tunnel
        }

        if (-not $tunnel) {
            $tunnel = Start-Tunnel
        }
    }
} finally {
    Write-SupervisorLog 'Supervisor stopping.'
    if ($owned) {
        $mutex.ReleaseMutex()
    }
    $mutex.Dispose()
}