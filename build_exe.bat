@echo off
setlocal
cd /d "%~dp0"

set "PY=python"
if exist "myenv\Scripts\python.exe" (
    set "PY=myenv\Scripts\python.exe"
) else if exist ".venv\Scripts\python.exe" (
    set "PY=.venv\Scripts\python.exe"
)

echo Building standalone PortfolioBuilderCMS.exe ...
"%PY%" -m PyInstaller ^
  --noconfirm ^
  --clean ^
  --onefile ^
  --windowed ^
  --name "PortfolioBuilderCMS" ^
  --icon "assets\app_icon.ico" ^
  --add-data "themes;themes" ^
  --add-data "templates;templates" ^
  --add-data "local_admin\index.html;local_admin" ^
  --add-data "data.json;." ^
  --add-data "app\static;app\static" ^
  --add-data "THEMES_CATALOG.md;." ^
  --add-data "THIRD_PARTY_NOTICES.md;." ^
  --hidden-import "uvicorn.logging" ^
  --hidden-import "uvicorn.loops" ^
  --hidden-import "uvicorn.loops.auto" ^
  --hidden-import "uvicorn.protocols" ^
  --hidden-import "uvicorn.protocols.http" ^
  --hidden-import "uvicorn.protocols.http.auto" ^
  --hidden-import "uvicorn.protocols.websockets" ^
  --hidden-import "uvicorn.protocols.websockets.auto" ^
  --hidden-import "uvicorn.lifespan" ^
  --hidden-import "uvicorn.lifespan.on" ^
  --hidden-import "local_admin.main" ^
  --hidden-import "webview.platforms.edgechromium" ^
  desktop_app.py

echo.
if exist "dist\PortfolioBuilderCMS.exe" (
    echo Done! Shareable app created at: dist\PortfolioBuilderCMS.exe
) else (
    echo Build failed. Check the messages above.
)
pause
