@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js LTS from nodejs.org first. & pause & exit /b)
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
node server.js
pause
