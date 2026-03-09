@echo off
echo.
echo  ========================================
echo   Auditoria Web y SEO - Gemini
echo   El Arquitecto de Decisiones
echo  ========================================
echo.

:: Check .env exists
if not exist "%~dp0.env" (
    echo  ERROR: No se encontro el archivo .env
    echo  Ejecuta INSTALAR.bat primero, luego edita .env con tu GEMINI_API_KEY
    echo.
    pause
    exit /b 1
)

:: Check node_modules exist
if not exist "%~dp0server\node_modules" (
    echo  ERROR: Dependencias no instaladas. Ejecuta INSTALAR.bat primero.
    echo.
    pause
    exit /b 1
)

echo  Arrancando servidor proxy (puerto 3001)...
start "Servidor Gemini" cmd /k "cd /d %~dp0server && npm run dev"

:: Wait a moment for the server to start
timeout /t 3 /nobreak >nul

echo  Arrancando frontend (puerto 5173)...
start "Frontend Vite" cmd /k "cd /d %~dp0frontend && npm run dev"

:: Wait for Vite to start
timeout /t 5 /nobreak >nul

echo.
echo  Abriendo navegador...
start http://localhost:5173

echo.
echo  ========================================
echo   App corriendo en: http://localhost:5173
echo   Servidor API en:  http://localhost:3001
echo  ========================================
echo.
echo  Para detener: cierra las dos ventanas de terminal.
echo.
pause
