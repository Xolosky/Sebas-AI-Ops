@echo off
setlocal
title 🚀 Sebas AI - Git Auto Push

for /f "delims=" %%B in ('git rev-parse --abbrev-ref HEAD') do set BRANCH=%%B

echo 📋 Rama actual: %BRANCH%
git status -s
echo.

set /p COMMIT_MSG=📝 Ingresa mensaje de commit (vacío = cancelar): 
if "%COMMIT_MSG%"=="" (
    echo ❌ Cancelado.
    pause
    exit /b 1
)

set /p CONFIRM=¿Subir estos cambios a origin/%BRANCH%? (s/N): 
if /i not "%CONFIRM%"=="s" (
    echo ❌ Cancelado.
    pause
    exit /b 1
)

git add .
git commit -m "%COMMIT_MSG%" || (echo ❌ Commit fallido & pause & exit /b 1)
git push origin %BRANCH% || (echo ❌ Push fallido & pause & exit /b 1)

echo ✅ Push completado con éxito.
pause
