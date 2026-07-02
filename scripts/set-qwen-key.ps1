param(
    [Parameter(Mandatory = $true)]
    [string]$ApiKey,

    [string]$Model = "qwen-plus"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$DefaultBackendRoot = Join-Path (Split-Path -Parent $ProjectRoot) "emotional_chat"
$BackendRoot = if ($env:EMOTIONAL_CHAT_ROOT) { $env:EMOTIONAL_CHAT_ROOT } else { $DefaultBackendRoot }
$ConfigPath = Join-Path $BackendRoot "config.env"

if (-not (Test-Path $BackendRoot)) {
    Write-Host "emotional_chat not found at: $BackendRoot" -ForegroundColor Red
    Write-Host "Clone the repo or set EMOTIONAL_CHAT_ROOT." -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path $ConfigPath)) {
    Copy-Item (Join-Path $BackendRoot "config.env.example") $ConfigPath
}

$content = Get-Content $ConfigPath
$content = $content -replace '^LLM_API_KEY=.*', "LLM_API_KEY=$ApiKey"
$content = $content -replace '^LLM_BASE_URL=.*', 'LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1'
$content = $content -replace '^DEFAULT_MODEL=.*', "DEFAULT_MODEL=$Model"
$content | Set-Content -Encoding UTF8 $ConfigPath

Write-Host "Qwen config saved to: $ConfigPath" -ForegroundColor Green
Write-Host "Model: $Model" -ForegroundColor Cyan
Write-Host "Restart backend: .\scripts\start-backend.ps1 -Full" -ForegroundColor Yellow
