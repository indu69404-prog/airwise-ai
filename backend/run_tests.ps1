param(
    [string]$Target = "run_all_tests.py"
)

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "AirWise AI - Automated Test Runner" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

$VenvPython = Join-Path $PSScriptRoot "venv\Scripts\python.exe"

if (Test-Path $VenvPython) {
    Write-Host "Using Virtual Environment: $VenvPython" -ForegroundColor Green
    & $VenvPython (Join-Path $PSScriptRoot $Target)
} else {
    Write-Host "Virtual environment not found, falling back to system python..." -ForegroundColor Yellow
    python (Join-Path $PSScriptRoot $Target)
}
