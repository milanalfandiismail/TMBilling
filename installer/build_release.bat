@echo off
setlocal enabledelayedexpansion
set "INST_DIR=%~dp0"
for %%I in ("%INST_DIR%..") do set "ROOT_DIR=%%~fI"
set "REL_DIR=%INST_DIR%output\release"
set "SRV_DIR=%INST_DIR%output\manual\server"
set "CLI_DIR=%INST_DIR%output\manual\client"

set "VERSION="
for /f "tokens=3 delims= " %%V in ('findstr /b /c:"version = " "%ROOT_DIR%\app-rust\Cargo.toml"') do (
    set "VERSION=%%~V"
    goto :got_ver
)
:got_ver
if "%VERSION%"=="" (
    echo [ERROR] Gagal membaca versi dari app-rust\Cargo.toml
    exit /b 1
)

if not exist "%REL_DIR%" mkdir "%REL_DIR%"

echo [1/3] Build paket server v%VERSION%...
call "%INST_DIR%build_manual_server.bat" || exit /b 1

set "ZIP_PATH=%REL_DIR%\TMBilling_Server_v%VERSION%.zip"
echo [2/3] Kemas auto-update ZIP: %ZIP_PATH%
powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $srv = (Resolve-Path '%SRV_DIR%').Path; $zip = '%ZIP_PATH%'; if (Test-Path $zip) { Remove-Item -Force $zip }; $za = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create); try { Get-ChildItem -Path $srv -Recurse -File | ForEach-Object { $rel = $_.FullName.Substring($srv.Length + 1).Replace('\', '/'); [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($za, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null } } finally { $za.Dispose() }" || exit /b 1

if exist "%CLI_DIR%\TMBilling.exe" (
    copy /Y "%CLI_DIR%\TMBilling.exe" "%REL_DIR%\TMBilling.exe" >nul
)

echo [3/3] Cek Inno Setup (opsional untuk Setup .exe)...
set "ISCC="
for %%P in ("iscc.exe") do if not "%%~$PATH:P"=="" set "ISCC=%%~$PATH:P"
if "%ISCC%"=="" if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if "%ISCC%"=="" if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"

if not "%ISCC%"=="" (
    if exist "%CLI_DIR%\TMBilling.exe" (
        "%ISCC%" /O"%REL_DIR%" "%INST_DIR%TMBilling-Server.iss" || exit /b 1
        "%ISCC%" /O"%REL_DIR%" "%INST_DIR%TMBilling-Client.iss" || exit /b 1
    ) else (
        echo [INFO] Lewati TMBilling-Client.iss ^(jalankan build_manual_client.bat dulu^).
        "%ISCC%" /O"%REL_DIR%" "%INST_DIR%TMBilling-Server.iss" || exit /b 1
    )
) else (
    echo [INFO] ISCC.exe tidak ditemukan; hanya ZIP auto-update yang dibuat.
)

echo [OK] Artefak rilis v%VERSION% siap di: %REL_DIR%
exit /b 0
