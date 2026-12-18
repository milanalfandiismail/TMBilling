import ctypes
import ctypes.wintypes as w
import os
import subprocess
import time

from PIL import Image

u = ctypes.windll.user32
g = ctypes.windll.gdi32
OUT = os.environ.get("TEMP_OUT", r"X:\Temp\opencode\harness")
os.makedirs(OUT, exist_ok=True)


class RECT(ctypes.Structure):
    _fields_ = [("l", ctypes.c_long), ("t", ctypes.c_long), ("r", ctypes.c_long), ("b", ctypes.c_long)]


class BMI(ctypes.Structure):
    _fields_ = [("biSize", ctypes.c_uint32), ("biWidth", ctypes.c_long), ("biHeight", ctypes.c_long),
                ("biPlanes", ctypes.c_uint16), ("biBitCount", ctypes.c_uint16), ("biCompression", ctypes.c_uint32),
                ("biSizeImage", ctypes.c_uint32), ("biXPelsPerMeter", ctypes.c_long),
                ("biYPelsPerMeter", ctypes.c_long), ("biClrUsed", ctypes.c_uint32), ("biClrImportant", ctypes.c_uint32)]


def rect(hwnd):
    r = RECT()
    u.GetWindowRect(hwnd, ctypes.byref(r))
    return r


def grab(hwnd):
    r = rect(hwnd)
    W, H = r.r - r.l, r.b - r.t
    hdc = u.GetWindowDC(hwnd)
    mdc = g.CreateCompatibleDC(hdc)
    bmp = g.CreateCompatibleBitmap(hdc, W, H)
    g.SelectObject(mdc, bmp)
    u.PrintWindow(hwnd, mdc, 2)
    bi = BMI(); bi.biSize = ctypes.sizeof(BMI); bi.biWidth = W; bi.biHeight = -H
    bi.biPlanes = 1; bi.biBitCount = 32
    buf = ctypes.create_string_buffer(W * H * 4)
    g.GetDIBits(mdc, bmp, 0, H, buf, ctypes.byref(bi), 0)
    return Image.frombuffer("RGBA", (W, H), buf, "raw", "BGRA", 0, 1).convert("RGB")


def find_window(pid, timeout=15.0):
    end = time.time() + timeout
    while time.time() < end:
        found = []

        @ctypes.WINFUNCTYPE(ctypes.c_bool, w.HWND, w.LPARAM)
        def cb(h, _):
            p = w.DWORD()
            u.GetWindowThreadProcessId(h, ctypes.byref(p))
            if p.value == pid and u.IsWindowVisible(h):
                found.append(h)
            return True

        u.EnumWindows(cb, 0)
        if found:
            return found[0]
        time.sleep(0.3)
    raise SystemExit("jendela klien tidak muncul")


def click_abs(hwnd, ax, ay, settle=1.4):
    r = rect(hwnd)
    u.SetCursorPos(r.l + ax, r.t + ay)
    u.mouse_event(2, 0, 0, 0, 0)
    u.mouse_event(4, 0, 0, 0, 0)
    time.sleep(settle)


def click(hwnd, fx, fy, settle=0.8):
    r = rect(hwnd)
    u.SetCursorPos(r.l + int((r.r - r.l) * fx), r.t + int((r.b - r.t) * fy))
    u.mouse_event(2, 0, 0, 0, 0)
    u.mouse_event(4, 0, 0, 0, 0)
    time.sleep(settle)


def key(hwnd, vk):
    u.PostMessageW(hwnd, 0x0100, vk, 0)
    time.sleep(0.2)
    u.PostMessageW(hwnd, 0x0101, vk, 0)
    time.sleep(0.8)


def accent_box(img, min_row=300):
    """Kotak accent terbesar per baris (tombol Masuk), mengabaikan underline tab."""
    w, h = img.size
    xs, ys = [], []
    for y in range(0, h, 2):
        row = []
        for x in range(0, w, 2):
            r, g, b = img.getpixel((x, y))
            if g > 170 and r < 110 and 140 < b < 200:
                row.append(x)
        if len(row) > min_row:
            xs += [row[0], row[-1]]; ys.append(y)
    if not xs:
        return None
    return min(xs), min(ys), max(xs), max(ys)


def white_pct(img, box=None):
    src = img.crop(box) if box else img
    px = list(src.getdata())
    return 100.0 * sum(1 for c in px if min(c) > 250) / max(1, len(px))


def start_client(exe, args, env_extra):
    env = dict(os.environ)
    env.update(env_extra)
    p = subprocess.Popen([exe] + args, env=env)
    hwnd = find_window(p.pid)
    time.sleep(1.5)
    return p, hwnd


def width(h):
    r = rect(h)
    return r.r - r.l
