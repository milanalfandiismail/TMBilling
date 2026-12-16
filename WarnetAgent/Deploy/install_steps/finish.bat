:: =========================================================================
:: 4. KONFIGURASI TIGHTVNC REGISTRY (HKCU & HKLM)
:: =========================================================================
echo 4. Mengkonfigurasi Registry TightVNC (Loopback ^& Remote Control Port 5900)...
if exist "%BASE_DIR%tightvnc_settings.reg" (
    reg import "%BASE_DIR%tightvnc_settings.reg" >nul 2>&1
) else if exist "%INSTALL_DIR%\tightvnc_settings.reg" (
    reg import "%INSTALL_DIR%\tightvnc_settings.reg" >nul 2>&1
)

reg add "HKCU\Software\TightVNC\Server" /v RfbPort /t REG_DWORD /d 5900 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v AcceptRfbConnections /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v AllowLoopback /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v LoopbackOnly /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v AlwaysShared /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v NeverShared /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v DisconnectAction /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v AcceptHttpConnections /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v UseVncAuthentication /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\TightVNC\Server" /v UseControlAuthentication /t REG_DWORD /d 0 /f >nul 2>&1

:: Legacy WinVNC3 key untuk kompatibilitas
reg add "HKCU\Software\ORL\WinVNC3" /v RfbPort /t REG_DWORD /d 5900 /f >nul 2>&1
reg add "HKCU\Software\ORL\WinVNC3" /v AllowLoopback /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\ORL\WinVNC3" /v LoopbackOnly /t REG_DWORD /d 0 /f >nul 2>&1

if "%IS_ADMIN%"=="1" (
    reg add "HKLM\Software\TightVNC\Server" /v RfbPort /t REG_DWORD /d 5900 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v AcceptRfbConnections /t REG_DWORD /d 1 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v AllowLoopback /t REG_DWORD /d 1 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v LoopbackOnly /t REG_DWORD /d 0 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v AlwaysShared /t REG_DWORD /d 1 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v NeverShared /t REG_DWORD /d 0 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v DisconnectAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v AcceptHttpConnections /t REG_DWORD /d 0 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v UseVncAuthentication /t REG_DWORD /d 1 /f >nul 2>&1
    reg add "HKLM\Software\TightVNC\Server" /v UseControlAuthentication /t REG_DWORD /d 0 /f >nul 2>&1

    reg add "HKLM\Software\ORL\WinVNC3" /v RfbPort /t REG_DWORD /d 5900 /f >nul 2>&1
    reg add "HKLM\Software\ORL\WinVNC3" /v AllowLoopback /t REG_DWORD /d 1 /f >nul 2>&1
    reg add "HKLM\Software\ORL\WinVNC3\Default" /v AllowLoopback /t REG_DWORD /d 1 /f >nul 2>&1
)
echo    [OK] Konfigurasi Registry TightVNC siap.

:: =========================================================================
:: 4b. KONFIGURASI WINDOWS DEFENDER FIREWALL (PORT 5900 & TVNSERVER)
:: =========================================================================
echo    Mendaftarkan aturan Inbound Windows Defender Firewall (Port 5900)...
netsh advfirewall firewall delete rule name="TMBilling VNC (Port 5900)" >nul 2>&1
netsh advfirewall firewall delete rule name="TMBilling TightVNC Server" >nul 2>&1
netsh advfirewall firewall delete rule name="TMBilling TightVNC Server (Root)" >nul 2>&1

netsh advfirewall firewall add rule name="TMBilling VNC (Port 5900)" dir=in action=allow protocol=TCP localport=5900 enable=yes >nul 2>&1
if exist "%INSTALL_DIR%\TightVNC\tvnserver.exe" (
    netsh advfirewall firewall add rule name="TMBilling TightVNC Server" dir=in action=allow program="%INSTALL_DIR%\TightVNC\tvnserver.exe" enable=yes >nul 2>&1
)
if exist "%INSTALL_DIR%\tvnserver.exe" (
    netsh advfirewall firewall add rule name="TMBilling TightVNC Server (Root)" dir=in action=allow program="%INSTALL_DIR%\tvnserver.exe" enable=yes >nul 2>&1
)
echo    [OK] Aturan Firewall Remote VNC telah disesuaikan.

:: =========================================================================
:: 5. CREATE ADMIN CREDENTIALS DOCUMENTATION
:: =========================================================================
if exist "%INSTALL_DIR%\config.ini" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%BASE_DIR%create_admin_creds.ps1" -InstallDir "%INSTALL_DIR%" -PlainUser "%INPUT_ADMIN_USER%" -PlainPass "%INPUT_ADMIN_PASS%" >nul 2>&1
)

:: =========================================================================
:: 6. REGISTER STARTUP SHORTCUT (HANYA SATU LOKASI STARTUP)
:: =========================================================================
echo 5. Membuat shortcut Startup otomatis...
set "SHORTCUT_CREATED=0"

:: 1. Prioritaskan All-Users Startup (ProgramData)
powershell -ExecutionPolicy Bypass -Command "$WshShell = New-Object -ComObject WScript.Shell; $allUsersPath = 'C:\ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp\MGCTM.lnk'; $Shortcut = $WshShell.CreateShortcut($allUsersPath); $Shortcut.TargetPath = '%INSTALL_DIR%\MGCTM.exe'; $Shortcut.WorkingDirectory = '%INSTALL_DIR%'; $Shortcut.Save()" >nul 2>&1
if exist "C:\ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp\MGCTM.lnk" (
    set "SHORTCUT_CREATED=1"
    :: Hapus duplikat di AppData jika ada agar tidak ada 2 startup shortcut yang berjalan bersamaan
    powershell -ExecutionPolicy Bypass -Command "$userLnk = [System.IO.Path]::Combine($env:APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'MGCTM.lnk'); if (Test-Path $userLnk) { Remove-Item $userLnk -Force }" >nul 2>&1
) else (
    :: 2. Fallback ke User Startup Folder HANYA jika gagal membuat di ProgramData (misal user standar tanpa hak tulis ProgramData)
    powershell -ExecutionPolicy Bypass -Command "$WshShell = New-Object -ComObject WScript.Shell; $lnkPath = [System.IO.Path]::Combine($env:APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'MGCTM.lnk'); $Shortcut = $WshShell.CreateShortcut($lnkPath); $Shortcut.TargetPath = '%INSTALL_DIR%\MGCTM.exe'; $Shortcut.WorkingDirectory = '%INSTALL_DIR%'; $Shortcut.Save()" >nul 2>&1
    if not errorlevel 1 set "SHORTCUT_CREATED=1"
)

if "%SHORTCUT_CREATED%"=="1" (
    echo    [SUKSES] Shortcut Startup berhasil dipasang.
) else (
    echo    [INFO] Shortcut Startup dilewati.
)

:: =========================================================================
:: 7. COMPUTE FILE INTEGRITY HASHES
:: =========================================================================
echo 6. Menghitung dan menyimpan hash integritas proteksi ke Registry...
if exist "%BASE_DIR%write_hashes.ps1" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%BASE_DIR%write_hashes.ps1" -InstallDir "%INSTALL_DIR%" -IsAdmin "%IS_ADMIN%"
) else if exist "%INSTALL_DIR%\write_hashes.ps1" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%INSTALL_DIR%\write_hashes.ps1" -InstallDir "%INSTALL_DIR%" -IsAdmin "%IS_ADMIN%"
)

:: =========================================================================
:: 8. START AGENT IMMEDIATELY
:: =========================================================================
echo 7. Menjalankan Agen TMBilling di background...
start "" "%INSTALL_DIR%\MGCTM.exe"

echo.
echo =========================================================================
echo   INSTALASI SELESAI! TMBilling Agent berjalan senyap di background.
echo   Folder Instalasi: %INSTALL_DIR%
echo =========================================================================
echo.
if exist "%INSTALL_DIR%\admin_credentials.txt" (
    echo   [PENTING] Kredensial Admin Darurat disimpan di:
    echo   %INSTALL_DIR%\admin_credentials.txt
    echo.
)
pause
goto :eof
