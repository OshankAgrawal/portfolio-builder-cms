@echo off
setlocal
cd /d "%~dp0"

set "ISCC="
for %%P in (
    "iscc.exe"
    "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"
    "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
    "%ProgramFiles%\Inno Setup 6\ISCC.exe"
) do (
    if not defined ISCC (
        if exist %%P set "ISCC=%%~P"
    )
)

if not defined ISCC (
    where iscc.exe >nul 2>nul && set "ISCC=iscc.exe"
)

if not defined ISCC (
    echo Inno Setup 6 (ISCC.exe) was not found.
    echo Install it with: winget install JRSoftware.InnoSetup
    pause
    exit /b 1
)

if not exist "dist\PortfolioBuilderCMS.exe" (
    echo dist\PortfolioBuilderCMS.exe not found. Run build_exe.bat first.
    pause
    exit /b 1
)

echo Compiling PortfolioBuilderCMS-Setup.exe ...
"%ISCC%" "installer\PortfolioBuilderCMS.iss"

echo.
if exist "dist\PortfolioBuilderCMS-Setup.exe" (
    echo Done! Installer created at: dist\PortfolioBuilderCMS-Setup.exe
) else (
    echo Installer build failed.
)
pause
