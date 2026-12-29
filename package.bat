@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================
echo   Packaging static assets to dist\earth.zip (POSIX /)
echo ==================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop'; " ^
  "Add-Type -AssemblyName System.IO.Compression; " ^
  "Add-Type -AssemblyName System.IO.Compression.FileSystem; " ^
  "$root = (Get-Location).Path; " ^
  "$dist = Join-Path $root 'dist'; " ^
  "$stage = Join-Path $dist '_staging'; " ^
  "$zipPath = Join-Path $dist 'earth.zip'; " ^
  "if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }; " ^
  "if (Test-Path $zipPath) { Remove-Item $zipPath -Force }; " ^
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
  "$fs = [System.IO.File]::Open($zipPath, [System.IO.FileMode]::Create); " ^
  "$archive = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create, $false); " ^
  "try { " ^
  "  $stagePrefixLen = $stage.Length + 1; " ^
  "  $files = Get-ChildItem -Path $stage -Recurse -File | Where-Object { $_.FullName -notmatch '\\high(\\|$)' }; " ^
  "  foreach ($f in $files) { " ^
  "    $entryName = $f.FullName.Substring($stagePrefixLen) -replace '\\', '/'; " ^
  "    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $f.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null; " ^
  "  } " ^
  "} finally { " ^
  "  $archive.Dispose(); " ^
  "  $fs.Dispose(); " ^
  "}; " ^
  "Remove-Item $stage -Recurse -Force; " ^
  "$info = Get-Item $zipPath; " ^
  "$mb = [math]::Round($info.Length / 1MB, 2); " ^
  "Write-Host ''; " ^
  "Write-Host ('Done: ' + $zipPath + ' (' + $mb + ' MB, POSIX / paths)') -ForegroundColor Cyan;"

if errorlevel 1 (
  echo.
  echo [ERROR] Packaging failed.
  pause
  exit /b 1
)

echo.
pause
