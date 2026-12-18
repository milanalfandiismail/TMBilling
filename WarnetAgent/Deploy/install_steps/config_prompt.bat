echo.
echo =========================================================================
echo                PENGATURAN ALAMAT SERVER ^& API KEY
echo =========================================================================
set /p SERVER_IP="Masukkan IP atau Domain Server Billing [Default: 127.0.0.1]: "
if "%SERVER_IP%"=="" set SERVER_IP=127.0.0.1

:: Bersihkan input IP dari karakter http/https jika diinput oleh user
set SERVER_IP=%SERVER_IP:http://=%
set SERVER_IP=%SERVER_IP:https://=%

:: Cek apakah input mengandung port
echo %SERVER_IP%| findstr /i ":" >nul
if not errorlevel 1 (
    set FINAL_URL=http://%SERVER_IP%
    goto :url_ready
)

:: Cek apakah input domain
echo %SERVER_IP%| findstr /i "[a-z]" >nul
if not errorlevel 1 (
    set FINAL_URL=https://%SERVER_IP%
) else (
    set FINAL_URL=http://%SERVER_IP%:7015
)
:url_ready

set /p INPUT_API_KEY="Masukkan API Key Server [kosong = dibuat acak]: "
if "%INPUT_API_KEY%"=="" set INPUT_API_KEY=TM%RANDOM%%RANDOM%%RANDOM%
echo [!] API Key Client (SIMPAN, dipakai saat install client): %INPUT_API_KEY%

set /p INPUT_ADMIN_USER="Masukkan Username Admin Darurat [Default: TMBilling]: "
if "%INPUT_ADMIN_USER%"=="" set INPUT_ADMIN_USER=TMBilling

set INPUT_ADMIN_PASS=
set /p INPUT_ADMIN_PASS="Masukkan Password Admin Darurat [kosong = dibuat acak]: "
if "%INPUT_ADMIN_PASS%"=="" set INPUT_ADMIN_PASS=TM%RANDOM%%RANDOM%%RANDOM%%RANDOM%
if "%INPUT_ADMIN_PASS%"=="" goto :pass_ready
echo.
echo    [!] Password Admin Darurat (SIMPAN, dipakai saat server mati):
echo        %INPUT_ADMIN_PASS%
echo.
:pass_ready

echo.
echo    Menulis konfigurasi server dan mengamankan kredensial...

powershell -NoProfile -ExecutionPolicy Bypass -File "%BASE_DIR%write_config.ps1" -InstallDir "%INSTALL_DIR%" -ServerUrl "%FINAL_URL%" -ApiKey "%INPUT_API_KEY%" -EmergencyUser "%INPUT_ADMIN_USER%" -EmergencyToken "%INPUT_ADMIN_PASS%"

if errorlevel 1 (
    echo    [INFO] Menulis config.ini ^& Registry langsung...
    for /f "delims=" %%h in ('powershell -NoProfile -Command "$s=[System.Security.Cryptography.SHA256]::Create(); -join ($s.ComputeHash([System.Text.Encoding]::UTF8.GetBytes('%INPUT_ADMIN_USER%')) | ForEach-Object { '{0:x2}' -f $_ })"') do set HASH_USER=%%h
    for /f "delims=" %%h in ('powershell -NoProfile -Command "$s=[System.Security.Cryptography.SHA256]::Create(); -join ($s.ComputeHash([System.Text.Encoding]::UTF8.GetBytes('%INPUT_ADMIN_PASS%')) | ForEach-Object { '{0:x2}' -f $_ })"') do set HASH_PASS=%%h
    if "%HASH_USER%"=="" set HASH_USER=%INPUT_ADMIN_USER%
    if "%HASH_PASS%"=="" set HASH_PASS=%INPUT_ADMIN_PASS%
    reg add "HKCU\Software\TMBilling" /v Url /t REG_SZ /d "%FINAL_URL%" /f >nul 2>&1
    reg add "HKCU\Software\TMBilling" /v ApiKey /t REG_SZ /d "%INPUT_API_KEY%" /f >nul 2>&1
    reg add "HKCU\Software\TMBilling" /v EmergencyUser /t REG_SZ /d "%HASH_USER%" /f >nul 2>&1
    reg add "HKCU\Software\TMBilling" /v EmergencyToken /t REG_SZ /d "%HASH_PASS%" /f >nul 2>&1
    if "%IS_ADMIN%"=="1" (
        reg add "HKLM\Software\TMBilling" /v Url /t REG_SZ /d "%FINAL_URL%" /f >nul 2>&1
        reg add "HKLM\Software\TMBilling" /v ApiKey /t REG_SZ /d "%INPUT_API_KEY%" /f >nul 2>&1
        reg add "HKLM\Software\TMBilling" /v EmergencyUser /t REG_SZ /d "%HASH_USER%" /f >nul 2>&1
        reg add "HKLM\Software\TMBilling" /v EmergencyToken /t REG_SZ /d "%HASH_PASS%" /f >nul 2>&1
    )
    echo [TMBilling]> "%INSTALL_DIR%\config.ini"
    echo url=%FINAL_URL%>> "%INSTALL_DIR%\config.ini"
    echo apikey=%INPUT_API_KEY%>> "%INSTALL_DIR%\config.ini"
    echo emergency_user=%HASH_USER%>> "%INSTALL_DIR%\config.ini"
    echo emergency_token=%HASH_PASS%>> "%INSTALL_DIR%\config.ini"
)
goto :eof
