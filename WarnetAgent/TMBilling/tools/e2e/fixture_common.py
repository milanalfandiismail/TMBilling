"""Shared constants and helpers for the E2E fixture."""

import ctypes
import os
import socket
import time
from pathlib import Path

CLIENT_DIR = Path(__file__).resolve().parents[2]
REPO = CLIENT_DIR.parents[1]
SERVER_EXE = Path(os.environ.get("TM_SERVER_EXE") or REPO / "app-rust" / "target" / "release" / "tmbilling-server.exe")
CLIENT_EXE = CLIENT_DIR / "target" / "debug" / "TMBilling.exe"
CLIENT_KEY = "TM2026"

user32 = ctypes.windll.user32


def local_net():
    import uuid
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
    finally:
        s.close()
    mac = uuid.getnode()
    mac_str = ":".join(f"{(mac >> (8 * i)) & 0xFF:02X}" for i in range(6))
    return ip, mac_str


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def wait_until(fn, timeout, interval=0.25):
    deadline = time.monotonic() + timeout
    last = None
    while time.monotonic() < deadline:
        last = fn()
        if last:
            return last
        time.sleep(interval)
    raise AssertionError(f"timeout after {timeout}s, last value: {last!r}")
