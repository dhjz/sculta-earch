@echo off
cd /d "%~dp0"
echo Starting local HTTP server at http://localhost:8080/
echo Shortcuts: 1-5 Camera Presets ^| R Reset ^| Space Pause ^| D Toggle DOF
start "" http://localhost:8080/
python -m http.server 8080
