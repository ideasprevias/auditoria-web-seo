@echo off
echo.
echo  ========================================
echo   Instalando dependencias...
echo  ========================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo  ERROR: Node.js no esta instalado.
    echo  Descargalo en: https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo  [1/2] Instalando servidor...
cd /d "%~dp0server"
call npm install
if %errorlevel% neq 0 (
    echo  ERROR al instalar dependencias del servidor.
    pause
    exit /b 1
)

echo.
echo  [2/2] Instalando frontend...
cd /d "%~dp0frontend"
call npm install
if %errorlevel% neq 0 (
    echo  ERROR al instalar dependencias del frontend.
    pause
    exit /b 1
)

echo.
echo  ========================================
echo   Instalacion completada!
echo  ========================================
echo.

if not exist "%~dp0.env" (
    echo  IMPORTANTE: Copia .env.example a .env y pon tu GEMINI_API_KEY
    echo  Luego ejecuta: INICIAR.bat
    copy "%~dp0.env.example" "%~dp0.env" >nul
    echo  Se ha creado .env desde .env.example — editalo con tu key.
)

echo.
pause
