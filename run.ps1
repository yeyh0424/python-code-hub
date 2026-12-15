$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$venvPython = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
    Write-Host "未找到虚拟环境，请先运行 .\setup.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "Zzurvanaes Code 已启动：http://127.0.0.1:8080" -ForegroundColor Cyan
Write-Host "按 Ctrl+C 停止服务" -ForegroundColor DarkGray
& $venvPython -m uvicorn app:app --host 127.0.0.1 --port 8080