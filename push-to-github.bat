@echo off
title Push FinanceOS to GitHub
echo ===================================================
echo   FinanceOS - Updating GitHub Repository
echo   Remote: https://github.com/Pratham4908/FinanceOS.git
echo   Branch: master
echo ===================================================
echo.

cd /d "%~dp0"

echo Pushing commits to GitHub...
echo (If a browser window appears, click "Sign in" to authorize)
echo.

git push -u origin master

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ===================================================
    echo   SUCCESS! FinanceOS is updated on GitHub!
    echo   URL: https://github.com/Pratham4908/FinanceOS
    echo ===================================================
) else (
    echo.
    echo ===================================================
    echo   If you see "Repository not found":
    echo   Make sure repository exists at:
    echo   https://github.com/new (Name: FinanceOS)
    echo ===================================================
)

echo.
pause
