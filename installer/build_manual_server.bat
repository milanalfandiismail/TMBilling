@echo off
setlocal enabledelayedexpansion
set "INST_DIR=%~dp0"
for %%I in ("%INST_DIR%..") do set "ROOT_DIR=%%~fI"
set "OUT_DIR=%INST_DIR%output\manual\server"
set "MON_OUT=%OUT_DIR%\app\services\server_monitor"
set "MON_SRC=%ROOT_DIR%\app-rust\app\services\server_monitor"

if not exist "%OUT_DIR%" mkdir "%OUT_DIR%"
if not exist "%MON_OUT%" mkdir "%MON_OUT%"

echo [1/2] Build tmbilling-server (Release)...
cd /d "%ROOT_DIR%\app-rust"
cargo build --release -j 8
if errorlevel 1 exit /b 1
copy /Y "%ROOT_DIR%\app-rust\target\release\tmbilling-server.exe" "%OUT_DIR%\tmbilling-server.exe" >nul || exit /b 1

echo [2/2] Compile TMLHMService.cs (csc.exe) dan salin server_monitor...
set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC_EXE%" set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if exist "%CSC_EXE%" if exist "%MON_SRC%\TMLHMService.cs" (
    "%CSC_EXE%" /nologo /optimize /target:exe /out:"%MON_OUT%\TMLHMService.exe" /reference:"%MON_SRC%\LibreHardwareMonitorLib.dll" /reference:System.Management.dll "%MON_SRC%\TMLHMService.cs" "%MON_SRC%\TMLHMService\Collectors.cs" "%MON_SRC%\TMLHMService\Network.cs" "%MON_SRC%\TMLHMService\Json.cs"
    if errorlevel 1 exit /b 1
) else (
    if exist "%MON_SRC%\TMLHMService.exe" copy /Y "%MON_SRC%\TMLHMService.exe" "%MON_OUT%\TMLHMService.exe" >nul || exit /b 1
)
if exist "%MON_SRC%\LibreHardwareMonitorLib.dll" copy /Y "%MON_SRC%\LibreHardwareMonitorLib.dll" "%MON_OUT%\LibreHardwareMonitorLib.dll" >nul
if exist "%MON_SRC%\TMLHMService.sys" copy /Y "%MON_SRC%\TMLHMService.sys" "%MON_OUT%\TMLHMService.sys" >nul
copy /Y "%INST_DIR%assets\server\install_server.bat" "%OUT_DIR%\install_server.bat" >nul || exit /b 1
copy /Y "%INST_DIR%assets\server\app-icon.ico" "%OUT_DIR%\app-icon.ico" >nul || exit /b 1

if not exist "%OUT_DIR%\tmbilling-server.exe" (
    echo [ERROR] tmbilling-server.exe tidak tersedia di %OUT_DIR%
    exit /b 1
)
if not exist "%MON_OUT%\TMLHMService.exe" (
    echo [ERROR] TMLHMService.exe tidak tersedia di %MON_OUT%
    exit /b 1
)

echo [OK] Manual Server siap di: %OUT_DIR%
exit /b 0
