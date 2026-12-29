$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$port = 8080
Write-Host "Starting local HTTP server at http://localhost:$port/" -ForegroundColor Cyan
Write-Host "Shortcuts: 1-5 Camera Presets | R Reset | Space Pause | D Toggle DOF" -ForegroundColor Gray
Write-Host "Press Ctrl+C to stop." -ForegroundColor Gray
Start-Process "http://localhost:$port/"
python -m http.server $port
