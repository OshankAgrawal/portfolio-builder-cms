"""Standalone Windows desktop launcher for Portfolio Builder CMS.

Starts the local-only FastAPI backend (127.0.0.1) in a background thread
and opens the CMS inside a native Windows window via pywebview.
Falls back to the default web browser if WebView2/GUI initialization fails.
"""

from __future__ import annotations

import os
import socket
import sys
import threading
import time
import urllib.request
import webbrowser

# In PyInstaller --windowed builds, sys.stdout/sys.stderr are None.
# Redirect them to os.devnull so libraries calling .isatty() or .write() never crash.
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

import uvicorn

from local_admin.main import app


def find_free_port(preferred: int = 8000) -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", preferred)) != 0:
            return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def wait_for_server(url: str, timeout: float = 12.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=0.5) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.15)
    return False


def main() -> None:
    port = find_free_port(8000)
    url = f"http://127.0.0.1:{port}"

    config = uvicorn.Config(
        app,
        host="127.0.0.1",
        port=port,
        log_config=None,
        log_level="warning",
        access_log=False,
        use_colors=False,
    )
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    wait_for_server(f"{url}/api/themes", timeout=15.0)

    try:
        import webview

        webview.create_window(
            title="Portfolio Builder CMS",
            url=url,
            width=1360,
            height=860,
            min_size=(960, 620),
            resizable=True,
        )
        webview.start()
    except Exception:
        # Fallback to system browser if WebView2 runtime is missing
        webbrowser.open(url)
        try:
            while thread.is_alive():
                time.sleep(0.5)
        except KeyboardInterrupt:
            pass
    finally:
        server.should_exit = True
        sys.exit(0)


if __name__ == "__main__":
    main()
