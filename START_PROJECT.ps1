$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

$apiCandidates = @(
    (Join-Path $root "Online Exam System\backend\ExamSystem.API"),
    (Join-Path $root "backend\ExamSystem.API")
)
$webCandidates = @(
    (Join-Path $root "Online Exam System\frontend\exam-portal"),
    (Join-Path $root "frontend\exam-portal")
)

$apiDir = $apiCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
$webDir = $webCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if (-not $apiDir) { throw "Could not locate ExamSystem.API folder from root: $root" }
if (-not $webDir) { throw "Could not locate exam-portal folder from root: $root" }

$extraPaths = @(
    "$env:ProgramFiles\dotnet",
    "$env:ProgramFiles\nodejs",
    "$env:APPDATA\npm"
) | Where-Object { Test-Path -LiteralPath $_ }

if ($extraPaths.Count -gt 0) {
    $env:PATH = ($extraPaths -join ";") + ";" + $env:PATH
}

Write-Host "Stopping any existing instances on ports 5135 and 4200..." -ForegroundColor Yellow
foreach ($port in @(5135, 4200)) {
    Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique |
        ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }
}

$apiLog = Join-Path $env:TEMP "galaxy_api.log"
$webLog = Join-Path $env:TEMP "galaxy_web.log"
Remove-Item -LiteralPath $apiLog, $webLog -Force -ErrorAction SilentlyContinue

Write-Host "1. Starting ASP.NET Core Backend API (http://127.0.0.1:5135) -> $apiDir" -ForegroundColor Cyan
Start-Process powershell -WorkingDirectory $apiDir -ArgumentList "-NoExit", "-Command", "dotnet run --urls http://127.0.0.1:5135 2>&1 | Tee-Object -FilePath '$apiLog'"

Start-Sleep -Seconds 4

Write-Host "2. Starting Angular Frontend (http://localhost:4200) -> $webDir" -ForegroundColor Green
Start-Process powershell -WorkingDirectory $webDir -ArgumentList "-NoExit", "-Command", "if (-not (Test-Path -LiteralPath 'node_modules')) { npm install }; npm start -- -o 2>&1 | Tee-Object -FilePath '$webLog'"
