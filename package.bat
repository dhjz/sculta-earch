@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================
echo   Packaging static assets to dist\earth.zip
echo ==================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop'; " ^
  "$root = (Get-Location).Path; " ^
  "$dist = Join-Path $root 'dist'; " ^
  "$stage = Join-Path $dist '_staging'; " ^
  "$zip = Join-Path $dist 'earth.zip'; " ^
  "if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }; " ^
  "if (Test-Path $zip) { Remove-Item $zip -Force }; " ^
  "New-Item -ItemType Directory -Force -Path $dist, $stage | Out-Null; " ^
  "$items = @('index.html', 'src', 'models', 'textures'); " ^
  "foreach ($item in $items) { " ^
  "  $src = Join-Path $root $item; " ^
  "  if (Test-Path $src) { " ^
  "    Copy-Item -Path $src -Destination (Join-Path $stage $item) -Recurse -Force; " ^
  "    Write-Host ('  + ' + $item) -ForegroundColor Green; " ^
  "  } else { " ^
  "    Write-Host ('  ! Missing: ' + $item) -ForegroundColor Yellow; " ^
  "  } " ^
  "}; " ^
  "Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal -Force; " ^
  "Remove-Item $stage -Recurse -Force; " ^
  "$info = Get-Item $zip; " ^
  "$mb = [math]::Round($info.Length / 1MB, 2); " ^
  "Write-Host ''; " ^
  "Write-Host ('Done: ' + $zip + ' (' + $mb + ' MB)') -ForegroundColor Cyan;"

if errorlevel 1 (
  echo.
  echo [ERROR] Packaging failed.
  pause
  exit /b 1
)

echo.
pause
