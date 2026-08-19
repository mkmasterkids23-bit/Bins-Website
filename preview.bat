@echo off
cd /d "%~dp0"
echo Starting local preview of BinS AI website...
echo If port 4000 is busy, close the other window first.
start "" cmd /c "npx --yes serve dist -l 4000"
timeout /t 10 /nobreak >nul
start "" http://localhost:4000