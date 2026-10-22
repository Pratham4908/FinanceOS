@echo off
title Push FinanceOS to GitHub
echo ===================================================
echo   FinanceOS - Updating GitHub Repository
echo   Remote: https://github.com/Pratham4908/FinanceOS.git
echo   Branch: master
echo ===================================================
echo.

cd /d "C:\FinanceOS final\FinanceOS"

echo Pushing commits to GitHub...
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
    echo   If repository was not found, create it here:
    echo   https://github.com/new (Name: FinanceOS)
    echo ===================================================
)

pause
