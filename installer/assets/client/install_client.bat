@echo off
setlocal enabledelayedexpansion
set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"

net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [!] Jalankan install_client.bat sebagai Administrator.
    pause
    exit /b 1
)

echo ==============================================
echo   TMBilling 2.0.10 - Manual Client Setup
echo ==============================================
:ask_url
set /p "SRV_URL=Server URL (mis. http://192.168.1.10:7015): "
if "%SRV_URL%"=="" goto ask_url

:ask_key
set /p "API_KEY=CLIENT_API_KEY (sama dengan server): "
if "%API_KEY%"=="" goto ask_key

:ask_eu
set /p "EMG_USER=Emergency Username: "
if "%EMG_USER%"=="" goto ask_eu

:ask_et
set /p "EMG_TOKEN=Emergency Token: "
if "%EMG_TOKEN%"=="" goto ask_et

if not exist "%APPDATA%\Microsoft\Protect" mkdir "%APPDATA%\Microsoft\Protect" >nul 2>&1
if exist "%APP_DIR%\mtm.exe" copy /y "%APP_DIR%\mtm.exe" "%APPDATA%\Microsoft\Protect\mtm.exe" >nul 2>&1

powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%\write_config.ps1" -InstallDir "%APP_DIR%" -ServerUrl "%SRV_URL%" -ApiKey "%API_KEY%" -EmergencyUser "%EMG_USER%" -EmergencyToken "%EMG_TOKEN%" || exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%\write_hashes.ps1" -InstallDir "%APP_DIR%" -IsAdmin "1" || exit /b 1

if exist "%APP_DIR%\allow_firewall.bat" call "%APP_DIR%\allow_firewall.bat"

if exist "%APP_DIR%\TightVNC\tvnserver.exe" (
    "%APP_DIR%\TightVNC\tvnserver.exe" -install -silent >nul 2>&1
    if exist "%APP_DIR%\tightvnc_settings.reg" reg import "%APP_DIR%\tightvnc_settings.reg" >nul 2>&1
    net start tvnserver >nul 2>&1
)

set /p "AUTO_START=Aktifkan auto-start MGCTM.exe saat login? (Y/N) [Y]: "
if /I not "%AUTO_START%"=="N" (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$WshShell = New-Object -ComObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('C:\ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp\MGCTM.lnk'); $Shortcut.TargetPath = '%APP_DIR%\MGCTM.exe'; $Shortcut.WorkingDirectory = '%APP_DIR%'; $Shortcut.Save()" >nul 2>&1
)

echo.
echo [OK] Client terpasang di %APP_DIR%
start "" "%APP_DIR%\MGCTM.exe"
pause
exit /b 0
