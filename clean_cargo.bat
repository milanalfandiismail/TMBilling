@echo off
setlocal enabledelayedexpansion
set "ROOT=%~dp0"

for %%D in (
    "app-rust"
    "WarnetAgent\TMBilling"
    "WarnetAgent\TMBilling_Monitor"
    "WarnetAgent\MGCTM"
    "WarnetAgent\TMBilling_Uninstaller"
    "WarnetAgent\mtm"
) do (
    if exist "%ROOT%%%~D\Cargo.toml" (
        echo [CLEAN] %%~D
        cargo clean --manifest-path "%ROOT%%%~D\Cargo.toml"
    )
)

if exist "%ROOT%installer\output" (
    echo [CLEAN] installer\output
    rmdir /s /q "%ROOT%installer\output"
)

echo [OK] Selesai membersihkan target Cargo dan installer\output.
exit /b 0
