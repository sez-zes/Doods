@echo off
setlocal
cd /d "%~dp0"
title Doods - keep this window open
set "VER=node-v24.24.0-win-x64"
set "NODE=runtime\%VER%\node.exe"
if exist "%NODE%" goto run
echo First start: downloading Node.js from nodejs.org. This happens once.
if not exist runtime mkdir runtime
"%SystemRoot%\System32\curl.exe" -fL -o runtime\node.zip https://nodejs.org/dist/v24.24.0/%VER%.zip
if errorlevel 1 goto failed
"%SystemRoot%\System32\certutil.exe" -hashfile runtime\node.zip SHA256 | findstr /i "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc" >nul
if errorlevel 1 goto failed
"%SystemRoot%\System32\tar.exe" -xf runtime\node.zip -C runtime
if errorlevel 1 goto failed
del runtime\node.zip
:run
"%NODE%" src\main.js
echo.
echo Doods has stopped.
pause
exit /b
:failed
echo.
echo The Node.js download did not work. Check your internet connection and run start.bat again.
pause
