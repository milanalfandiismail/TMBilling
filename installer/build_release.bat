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
if exist "%SRV_DIR%" rmdir /S /Q "%SRV_DIR%"
if exist "%CLI_DIR%" rmdir /S /Q "%CLI_DIR%"

echo [1/5] Build paket server v%VERSION%...
call "%INST_DIR%build_manual_server.bat" || exit /b 1

echo [2/5] Build paket client v%VERSION%...
call "%INST_DIR%build_manual_client.bat" || exit /b 1

set "ZIP_PATH=%REL_DIR%\TMBilling_Server_v%VERSION%.zip"
echo [3/5] Kemas auto-update ZIP server: %ZIP_PATH%
call :zip_dir "%SRV_DIR%" "%ZIP_PATH%" || exit /b 1

set "CLI_ZIP_PATH=%REL_DIR%\TMBilling_Client_v%VERSION%.zip"
echo [4/5] Kemas ZIP client: %CLI_ZIP_PATH%
call :zip_dir "%CLI_DIR%" "%CLI_ZIP_PATH%" || exit /b 1

copy /Y "%CLI_DIR%\TMBilling.exe" "%REL_DIR%\TMBilling.exe" >nul || exit /b 1

echo [5/5] Buat installer Inno Setup dan SHA256SUMS...
set "ISCC="
for %%P in ("iscc.exe") do if not "%%~$PATH:P"=="" set "ISCC=%%~$PATH:P"
if "%ISCC%"=="" if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if "%ISCC%"=="" if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if "%ISCC%"=="" if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"

if "%ISCC%"=="" (
    echo [ERROR] ISCC.exe tidak ditemukan; installer Setup .exe tidak dibuat.
    exit /b 1
)
"%ISCC%" /DMyAppVersion=%VERSION% /O"%REL_DIR%" "%INST_DIR%TMBilling-Server.iss" || exit /b 1
"%ISCC%" /DMyAppVersion=%VERSION% /O"%REL_DIR%" "%INST_DIR%TMBilling-Client.iss" || exit /b 1

powershell -NoProfile -Command "Get-ChildItem -Path '%REL_DIR%' -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } | Sort-Object Name | ForEach-Object { $h = (Get-FileHash -Algorithm SHA256 $_.FullName).Hash.ToLower(); $h + '  ' + $_.Name } | Set-Content -Encoding ascii '%REL_DIR%\SHA256SUMS.txt'" || exit /b 1

echo [OK] Artefak rilis v%VERSION% siap di: %REL_DIR%
exit /b 0

:zip_dir
powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem; $src = (Resolve-Path '%~1').Path; $zip = '%~2'; if (Test-Path $zip) { Remove-Item -Force $zip }; $za = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create); try { Get-ChildItem -Path $src -Recurse -File | ForEach-Object { $rel = $_.FullName.Substring($src.Length + 1).Replace('\', '/'); [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($za, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null } } finally { $za.Dispose() }"
exit /b %ERRORLEVEL%
