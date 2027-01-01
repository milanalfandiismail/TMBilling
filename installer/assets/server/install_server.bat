@echo off
setlocal enabledelayedexpansion
set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"

net session >nul 2>&1
if errorlevel 1 (
    echo [!] Jalankan install_server.bat sebagai Administrator.
    pause
    exit /b 1
)

echo ==============================================
echo   TMBilling 2.0.10 - Manual Server Setup
echo ==============================================
set /p "SRV_PORT=Port Server [7015]: "
if "%SRV_PORT%"=="" set "SRV_PORT=7015"

set /p "API_KEY=CLIENT_API_KEY (kosong = auto-generate): "
if "%API_KEY%"=="" (
    for /f "delims=" %%K in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString('N')"') do set "API_KEY=%%K"
)

set /p "ADM_USER=Admin Username [admin]: "
if "%ADM_USER%"=="" set "ADM_USER=admin"

:ask_pass
set /p "ADM_PASS=Admin Password (wajib): "
if "%ADM_PASS%"=="" goto ask_pass

powershell -NoProfile -Command "$p = Join-Path $env:APP_DIR '.env'; $lines = @(); if (Test-Path -LiteralPath $p) { $lines = @([System.IO.File]::ReadAllLines($p) | Where-Object { $_ -notmatch '^(PORT|CLIENT_API_KEY)=' }) }; $lines += ('PORT=' + $env:SRV_PORT); $lines += ('CLIENT_API_KEY=' + $env:API_KEY); [System.IO.File]::WriteAllLines($p, [string[]]$lines)" || exit /b 1

cd /d "%APP_DIR%"
"%APP_DIR%\tmbilling-server.exe" --init-admin "%ADM_USER%" "%ADM_PASS%" || exit /b 1

netsh advfirewall firewall delete rule name="TMBilling Server" >nul 2>&1
netsh advfirewall firewall add rule name="TMBilling Server" dir=in action=allow protocol=TCP localport=%SRV_PORT% >nul

set /p "AUTO_START=Aktifkan auto-start saat login Windows? (Y/N) [Y]: "
if /I not "%AUTO_START%"=="N" (
    powershell -NoProfile -Command "$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'TMBilling Server.lnk'; $ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut($lnk); $s.TargetPath = Join-Path $env:APP_DIR 'tmbilling-server.exe'; $s.WorkingDirectory = $env:APP_DIR; $s.IconLocation = Join-Path $env:APP_DIR 'app-icon.ico'; $s.Save()" || exit /b 1
    reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v "TMBillingServer" /f >nul 2>&1
) else (
    powershell -NoProfile -Command "$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'TMBilling Server.lnk'; if (Test-Path -LiteralPath $lnk) { Remove-Item -LiteralPath $lnk -Force }" >nul 2>&1
)

echo.
echo [OK] Server siap di %APP_DIR%
echo      Port           : %SRV_PORT%
echo      CLIENT_API_KEY : %API_KEY%
echo      Admin          : %ADM_USER%
pause
exit /b 0
