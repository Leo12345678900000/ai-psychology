param(
    [switch]$Dev,
    [switch]$Full
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$DevServer = Join-Path $ProjectRoot "server\dev_server.py"
$DefaultBackendRoot = Join-Path (Split-Path -Parent $ProjectRoot) "emotional_chat"
$BackendRoot = if ($env:EMOTIONAL_CHAT_ROOT) { $env:EMOTIONAL_CHAT_ROOT } else { $DefaultBackendRoot }

function Start-DevServer {
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host " Starting Dev API backend" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Docs: http://localhost:8000/docs"
    Set-Location $ProjectRoot
    $env:PYTHONUTF8 = "1"
    python $DevServer
}

function Start-FullBackend {
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host " Starting emotional_chat full backend" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan

    if (-not (Test-Path $BackendRoot)) {
        Write-Host "Backend not found: $BackendRoot" -ForegroundColor Yellow
        Write-Host "Clone emotional_chat or set EMOTIONAL_CHAT_ROOT, then retry." -ForegroundColor Yellow
        Write-Host "Falling back to Dev API." -ForegroundColor Yellow
        Start-DevServer
        return
    }

    if (-not (Test-Path "$BackendRoot\config.env")) {
        if (Test-Path "$BackendRoot\config.env.example") {
            Copy-Item "$BackendRoot\config.env.example" "$BackendRoot\config.env"
            Write-Host "Created config.env. Please set LLM_API_KEY." -ForegroundColor Yellow
        }
    }

    Set-Location $BackendRoot
    $env:PYTHONUTF8 = "1"
    $env:PROJECT_ROOT = $BackendRoot
    $env:LANGCHAIN_TRACING_V2 = "false"

    $VenvPython = Join-Path $BackendRoot ".venv\Scripts\python.exe"
    if (Test-Path $VenvPython) {
        & $VenvPython run_backend.py
    } else {
        python run_backend.py
    }
}

if ($Dev) {
    Start-DevServer
} elseif ($Full) {
    Start-FullBackend
} else {
    Write-Host "Trying full backend..." -ForegroundColor Yellow
    Write-Host "If it fails, run: .\scripts\start-backend.ps1 -Dev" -ForegroundColor Yellow
    try {
        Start-FullBackend
    } catch {
        Write-Host "Full backend failed, falling back to Dev API: $_" -ForegroundColor Red
        Start-DevServer
    }
}
