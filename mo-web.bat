@echo off
cd /d "%~dp0"
start "" http://localhost:5173
where python >nul 2>nul && (python -m http.server 5173) || (npx --yes serve -l 5173)
