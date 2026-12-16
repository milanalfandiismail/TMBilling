@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title TMBilling Agent ^& Kiosk Installer
color 0b

:: =========================================================================
:: CONFIGURATIONS (IP SERVER DAN API KEY DEFAULT WARNET)
:: =========================================================================
set "BASE_DIR=%~dp0"
set DEFAULT_SERVER_URL=http://127.0.0.1:7015
set DEFAULT_API_KEY=

call "%BASE_DIR%install_steps\bootstrap.bat"
if "%CONFIG_ACTION%"=="prompt" (
    call "%BASE_DIR%install_steps\config_prompt.bat"
) else if "%CONFIG_ACTION%"=="update" (
    call "%BASE_DIR%install_steps\config_update.bat"
)
call "%BASE_DIR%install_steps\finish.bat"
exit /b 0
