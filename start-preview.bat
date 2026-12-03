@echo off
cd /d "%~dp0"
echo Starting live preview with real images and content...
python preview-server.py
pause
