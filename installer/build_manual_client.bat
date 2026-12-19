@echo off
setlocal enabledelayedexpansion
set "INST_DIR=%~dp0"
for %%I in ("%INST_DIR%..") do set "ROOT_DIR=%%~fI"
set "OUT_DIR=%INST_DIR%output\manual\client"
set "WA_DIR=%ROOT_DIR%\WarnetAgent"

if not exist "%OUT_DIR%" mkdir "%OUT_DIR%"

echo [1/6] Build TMBilling dan TMGameLauncher (Rust GPUI)...
cd /d "%WA_DIR%\TMBilling"
cargo build --release -j 8 || exit /b 1
copy /Y "%WA_DIR%\TMBilling\target\release\TMBilling.exe" "%OUT_DIR%\TMBilling.exe" >nul || exit /b 1
copy /Y "%WA_DIR%\TMBilling\target\release\TMGameLauncher.exe" "%OUT_DIR%\TMGameLauncher.exe" >nul || exit /b 1

echo [2/6] Build TMMonitor (Rust)...
cd /d "%WA_DIR%\TMBilling_Monitor"
cargo build --release -j 8 || exit /b 1
copy /Y "%WA_DIR%\TMBilling_Monitor\target\release\TMMonitor.exe" "%OUT_DIR%\TMMonitor.exe" >nul || exit /b 1

echo [3/6] Build MGCTM (Rust)...
cd /d "%WA_DIR%\MGCTM"
cargo build --release -j 8 || exit /b 1
copy /Y "%WA_DIR%\MGCTM\target\release\MGCTM.exe" "%OUT_DIR%\MGCTM.exe" >nul || exit /b 1

echo [4/6] Build TMBilling_Uninstaller (Rust)...
cd /d "%WA_DIR%\TMBilling_Uninstaller"
cargo build --release -j 8 || exit /b 1
copy /Y "%WA_DIR%\TMBilling_Uninstaller\target\release\TMBilling_Uninstaller.exe" "%OUT_DIR%\TMBilling_Uninstaller.exe" >nul || exit /b 1

echo [5/6] Build mtm (Rust)...
cd /d "%WA_DIR%\mtm"
cargo build --release -j 8 || exit /b 1
copy /Y "%WA_DIR%\mtm\target\release\mtm.exe" "%OUT_DIR%\mtm.exe" >nul || exit /b 1

echo [6/6] Compile HardwareHelper.cs (csc.exe) dan salin helper + TightVNC...
set "MON_DIR=%WA_DIR%\TMBilling_Monitor"
set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC_EXE%" set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if exist "%CSC_EXE%" if exist "%MON_DIR%\HardwareHelper.cs" (
    "%CSC_EXE%" /nologo /optimize /target:exe /out:"%OUT_DIR%\HardwareHelper.exe" /reference:"%MON_DIR%\LibreHardwareMonitorLib.dll" /reference:"%MON_DIR%\HidSharp.dll" "%MON_DIR%\HardwareHelper.cs" "%MON_DIR%\HardwareHelper\Specs.cs" "%MON_DIR%\HardwareHelper\Sensors.cs" "%MON_DIR%\HardwareHelper\Runtime.cs"
    if errorlevel 1 exit /b 1
) else (
    if exist "%MON_DIR%\HardwareHelper.exe" copy /Y "%MON_DIR%\HardwareHelper.exe" "%OUT_DIR%\HardwareHelper.exe" >nul || exit /b 1
)
if exist "%MON_DIR%\HardwareHelper.sys" copy /Y "%MON_DIR%\HardwareHelper.sys" "%OUT_DIR%\HardwareHelper.sys" >nul || exit /b 1
if exist "%MON_DIR%\LibreHardwareMonitorLib.dll" copy /Y "%MON_DIR%\LibreHardwareMonitorLib.dll" "%OUT_DIR%\LibreHardwareMonitorLib.dll" >nul || exit /b 1
if exist "%MON_DIR%\HidSharp.dll" copy /Y "%MON_DIR%\HidSharp.dll" "%OUT_DIR%\HidSharp.dll" >nul || exit /b 1
xcopy /E /I /Y "%INST_DIR%assets\client\*" "%OUT_DIR%\" >nul || exit /b 1

if not exist "%OUT_DIR%\TMBilling.exe" (
    echo [ERROR] TMBilling.exe tidak tersedia di %OUT_DIR%
    exit /b 1
)
if not exist "%OUT_DIR%\mtm.exe" (
    echo [ERROR] mtm.exe tidak tersedia di %OUT_DIR%
    exit /b 1
)
if not exist "%OUT_DIR%\HardwareHelper.exe" (
    echo [ERROR] HardwareHelper.exe tidak tersedia di %OUT_DIR%
    exit /b 1
)
if not exist "%OUT_DIR%\LibreHardwareMonitorLib.dll" (
    echo [ERROR] LibreHardwareMonitorLib.dll tidak tersedia di %OUT_DIR%
    exit /b 1
)
if not exist "%OUT_DIR%\HidSharp.dll" (
    echo [ERROR] HidSharp.dll tidak tersedia di %OUT_DIR%
    exit /b 1
)

echo [OK] Manual Client siap di: %OUT_DIR%
exit /b 0
