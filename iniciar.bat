@echo off
chcp 65001 >nul
title La feria de Lucky - servidor
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js 22.18 o superior: https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Instalando por primera vez, necesita internet... & call npm ci || (pause & exit /b 1))
if not exist web\dist\index.html (echo Preparando las pantallas... & call npm run build || (pause & exit /b 1))
echo Abriendo http://localhost:4000
echo Para terminar, cierra esta ventana.
start "" /b cmd /c "curl -s -o nul --retry 30 --retry-delay 1 --retry-connrefused http://127.0.0.1:4000 && start http://localhost:4000"
node servidor\src\index.ts
pause
