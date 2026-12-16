:: =========================================================================
:: CONFIGURATIONS (IP SERVER DAN API KEY DEFAULT WARNET)
:: =========================================================================
set DEFAULT_SERVER_URL=http://127.0.0.1:7015
set DEFAULT_API_KEY=

:: =========================================================================
:: 1. CHECK PERMISSIONS (SUPPORT BOTH ADMIN & RUN BIASA / NON-ADMIN)
:: =========================================================================
set "IS_ADMIN=0"
net session >nul 2>&1
if %errorlevel% equ 0 (
    set "IS_ADMIN=1"
)

cls
echo =========================================================================
echo         TMBILLING AGENT ^& KIOSK - PREMIUM AUTO INSTALLER
echo =========================================================================
echo.
if "%IS_ADMIN%"=="1" (
    echo [MODE] Dijalankan sebagai Administrator ^(Full System Access^).
) else (
    echo [MODE] Dijalankan sebagai Pengguna Standar ^(Run Biasa / Non-Admin^).
    echo        Installer akan menyesuaikan folder dan Registry secara otomatis.
)
echo.

:: =========================================================================
:: 2. PREPARE DIRECTORY & STOP PROCESSES
:: =========================================================================
set "INSTALL_DIR=C:\TMBILLING"

:: Jika bukan admin, cek apakah C:\TMBILLING dapat ditulis; jika tidak, gunakan LOCALAPPDATA
if "%IS_ADMIN%"=="0" (
    mkdir "%INSTALL_DIR%" >nul 2>&1
    if not exist "%INSTALL_DIR%" (
        set "INSTALL_DIR=%LOCALAPPDATA%\TMBilling"
        if not exist "!INSTALL_DIR!" mkdir "!INSTALL_DIR!" >nul 2>&1
    )
) else (
    if not exist "%INSTALL_DIR%" (
        mkdir "%INSTALL_DIR%" >nul 2>&1
    )
)

echo 1. Menghentikan proses lama yang berjalan (jika ada)...
taskkill /F /IM MGCTM.exe /IM TMMonitor.exe /IM HardwareHelper.exe /IM TMBilling.exe /IM TMGameLauncher.exe /IM mtm.exe /IM tvnserver.exe >nul 2>&1
timeout /t 2 /nobreak >nul

:: Bersihkan file cache/temp hardware lama dari mesin sebelumnya
del /f /q "%INSTALL_DIR%\hardware_temp.json" >nul 2>&1
del /f /q "%INSTALL_DIR%\hardware_temp.json.tmp" >nul 2>&1
del /f /q "%INSTALL_DIR%\hardware_interval.txt" >nul 2>&1
del /f /q "%INSTALL_DIR%\tmmonitor.lock" >nul 2>&1

echo 2. Lokasi instalasi: %INSTALL_DIR%
echo.

:: =========================================================================
:: 3. COPYING BINARIES & FILES
:: =========================================================================
echo 3. Menyalin berkas Agen, Kiosk, dan Utilitas...
copy /y "%BASE_DIR%MGCTM.exe" "%INSTALL_DIR%\" >nul 2>&1
copy /y "%BASE_DIR%TMMonitor.exe" "%INSTALL_DIR%\" >nul 2>&1
copy /y "%BASE_DIR%TMBilling.exe" "%INSTALL_DIR%\" >nul 2>&1
copy /y "%BASE_DIR%TMGameLauncher.exe" "%INSTALL_DIR%\" >nul 2>&1
copy /y "%BASE_DIR%HardwareHelper.sys" "%INSTALL_DIR%\" >nul 2>&1

if exist "%BASE_DIR%TightVNC" (
    xcopy /e /y /i "%BASE_DIR%TightVNC" "%INSTALL_DIR%\TightVNC" >nul 2>&1
)
if exist "%BASE_DIR%tightvnc_settings.reg" (
    copy /y "%BASE_DIR%tightvnc_settings.reg" "%INSTALL_DIR%\" >nul 2>&1
)
if exist "%BASE_DIR%TMBilling_Uninstaller.exe" (
    copy /y "%BASE_DIR%TMBilling_Uninstaller.exe" "%INSTALL_DIR%\" >nul 2>&1
)
if exist "%BASE_DIR%write_hashes.ps1" (
    copy /y "%BASE_DIR%write_hashes.ps1" "%INSTALL_DIR%\" >nul 2>&1
)

:: Salin mtm.exe ke folder Protect APPDATA
if not exist "%APPDATA%\Microsoft\Protect" (
    mkdir "%APPDATA%\Microsoft\Protect" >nul 2>&1
)
copy /y "%BASE_DIR%mtm.exe" "%APPDATA%\Microsoft\Protect\" >nul 2>&1

:: Cek apakah file config.ini sudah ada di folder instalasi
if exist "%INSTALL_DIR%\config.ini" (
    findstr /i "^\[Server\]" "%INSTALL_DIR%\config.ini" >nul 2>&1
    if not errorlevel 1 (
        echo    Terdeteksi format config lama [Server], memperbarui ke format [TMBilling]...
        del /f "%INSTALL_DIR%\config.ini" >nul 2>&1
        set "CONFIG_ACTION=prompt"
        goto :eof
    )
    echo    Berkas config.ini sudah ada, membaca dan memperbarui Registry...
    set "CONFIG_ACTION=update"
    goto :eof
)

:: Cek apakah ada config.ini bawaan di folder Deploy
if exist "%BASE_DIR%config.ini" (
    echo    Menyalin config.ini bawaan dari folder installer...
    copy /y "%BASE_DIR%config.ini" "%INSTALL_DIR%\" >nul 2>&1
    set "CONFIG_ACTION=update"
    goto :eof
)
set "CONFIG_ACTION=prompt"
goto :eof
