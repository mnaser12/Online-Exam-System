$root = $PSScriptRoot
$apiDir = if (Test-Path "$root\Online Exam System\backend\ExamSystem.API") { "$root\Online Exam System\backend\ExamSystem.API" } else { "$root\backend\ExamSystem.API" }
$webDir = if (Test-Path "$root\Online Exam System\frontend\exam-portal") { "$root\Online Exam System\frontend\exam-portal" } else { "$root\frontend\exam-portal" }

$extraPaths = @(
    "$env:ProgramFiles\dotnet",
    "$env:ProgramFiles\nodejs",
    "$env:APPDATA\npm"
) | Where-Object { Test-Path $_ }

if ($extraPaths.Count -gt 0) {
    $env:PATH = ($extraPaths -join ";") + ";" + $env:PATH
}

$apiLog = Join-Path $env:TEMP "galaxy_api.log"
$webLog = Join-Path $env:TEMP "galaxy_web.log"
Remove-Item $apiLog, $webLog -Force -ErrorAction SilentlyContinue

Write-Host "1. Starting ASP.NET Core Backend API (http://localhost:5135)..." -ForegroundColor Cyan
Start-Process powershell -WorkingDirectory $apiDir -ArgumentList "-NoExit", "-Command", "dotnet run --urls http://localhost:5135 2>&1 | Tee-Object -FilePath '$apiLog'"

Start-Sleep -Seconds 4

Write-Host "2. Starting Angular Frontend (http://localhost:4200)..." -ForegroundColor Green
Start-Process powershell -WorkingDirectory $webDir -ArgumentList "-NoExit", "-Command", "if (!(Test-Path node_modules)) { npm install }; npm start -- -o 2>&1 | Tee-Object -FilePath '$webLog'"