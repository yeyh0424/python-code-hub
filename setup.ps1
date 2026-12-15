$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$basePython = "C:\Users\yeyhc\AppData\Local\DClaude\python\python.exe"
if (-not (Test-Path $basePython)) {
    $basePython = "G:\網站總管\python311-full-portable\python.exe"
}
if (-not (Test-Path $basePython)) {
    throw '未找到可用的 Python 解释器，请手动修改 setup.ps1 中的 $basePython。'
}

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "创建虚拟环境 .venv ..." -ForegroundColor Cyan
    & $basePython -m venv .venv
}

& ".\.venv\Scripts\python.exe" -m pip install --disable-pip-version-check --upgrade pip
& ".\.venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt

Write-Host "依赖安装完成，运行 .\run.ps1 启动服务。" -ForegroundColor Green