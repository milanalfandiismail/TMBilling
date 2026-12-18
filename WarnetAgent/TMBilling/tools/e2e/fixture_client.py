"""Real GPUI client fixture for E2E tests."""

import ctypes
import os
import subprocess
import time

from .fixture_common import CLIENT_DIR, CLIENT_EXE, CLIENT_KEY, user32, wait_until


class Client:
    def __init__(self):
        self.proc = None
        self.hwnd = 0
        self.log_path = None
        self.log_file = None

    def start(self, server, env=None, args=()):
        subprocess.run(["taskkill", "/IM", "TMBilling.exe", "/F"],
                       capture_output=True)
        time.sleep(0.5)
        child_env = os.environ.copy()
        child_env.update({
            "TM_SERVER_URL": server.base_url,
            "TM_CLIENT_KEY": CLIENT_KEY,
            "TM_DEV_SAFE": "1",
            "TM_NO_POWER": "1",
        })
        if env:
            child_env.update(env)
        self.log_path = server.dir / "client.log"
        self.log_file = open(self.log_path, "w", encoding="utf-8")
        self.proc = subprocess.Popen(
            [str(CLIENT_EXE), *args], cwd=str(CLIENT_DIR), env=child_env,
            stdout=self.log_file, stderr=subprocess.STDOUT,
        )
        wait_until(self._find_window, 25)
        return self

    def _find_window(self):
        found = []

        @ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
        def cb(hwnd, _):
            pid = ctypes.c_ulong()
            user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            if pid.value == self.proc.pid and user32.IsWindowVisible(hwnd):
                found.append(int(hwnd))
            return True

        user32.EnumWindows(cb, 0)
        if found:
            self.hwnd = found[0]
            return True
        return False

    def rect(self):
        class RECT(ctypes.Structure):
            _fields_ = [("l", ctypes.c_long), ("t", ctypes.c_long),
                        ("r", ctypes.c_long), ("b", ctypes.c_long)]

        r = RECT()
        user32.GetWindowRect(self.hwnd, ctypes.byref(r))
        return (r.l, r.t, r.r, r.b)

    def size(self):
        l, t, r, b = self.rect()
        return (r - l, b - t)

    def click(self, x, y):
        lp = (y << 16) | (x & 0xFFFF)
        user32.PostMessageW(self.hwnd, 0x0200, 0, lp)
        user32.PostMessageW(self.hwnd, 0x0201, 1, lp)
        user32.PostMessageW(self.hwnd, 0x0202, 0, lp)
        time.sleep(0.2)

    def type_text(self, text):
        # gpui membaca teks dari WM_KEYDOWN (bukan WM_CHAR) saat tanpa handler IME.
        for ch in text:
            vk = user32.VkKeyScanW(ord(ch)) & 0xFF
            user32.PostMessageW(self.hwnd, 0x0100, vk, 0x00000001)
            user32.PostMessageW(self.hwnd, 0x0101, vk, 0xC0000001)
            time.sleep(0.03)

    def press(self, vk):
        scan = user32.MapVirtualKeyW(vk, 0) << 16
        user32.PostMessageW(self.hwnd, 0x0100, vk, scan | 1)
        user32.PostMessageW(self.hwnd, 0x0101, vk, 0xC0000001 | scan)
        time.sleep(0.2)

    def visible(self):
        return bool(self.hwnd and user32.IsWindowVisible(self.hwnd))
    def close_window(self):
        """Jalur Alt+F4: WM_CLOSE ke window, bukan klik tombol."""
        user32.PostMessageW(self.hwnd, 0x0010, 0, 0)
        time.sleep(0.3)
    def cpu_percent(self, seconds=5.0):
        """CPU process (% dari satu core) selama jendela ukur; WARP = renderer di CPU."""
        class FT(ctypes.Structure):
            _fields_ = [("low", ctypes.c_uint32), ("high", ctypes.c_uint32)]
        class Times(ctypes.Structure):
            _fields_ = [("creation", FT), ("exit", FT), ("kernel", FT), ("user", FT)]
        kernel32 = ctypes.windll.kernel32
        handle = kernel32.OpenProcess(0x1000, False, self.proc.pid)
        try:
            def ticks():
                t = Times()
                kernel32.GetProcessTimes(handle, ctypes.byref(t.creation),
                                         ctypes.byref(t.exit), ctypes.byref(t.kernel),
                                         ctypes.byref(t.user))
                return (t.kernel.high << 32 | t.kernel.low) + (t.user.high << 32 | t.user.low)
            first = ticks()
            time.sleep(seconds)
            return round((ticks() - first) / (seconds * 1e7) * 100.0, 1)
        finally:
            kernel32.CloseHandle(handle)
    def working_set(self):
        class PMC(ctypes.Structure):
            _fields_ = [("cb", ctypes.c_uint32), ("PageFaultCount", ctypes.c_uint32),
                        ("PeakWorkingSetSize", ctypes.c_size_t),
                        ("WorkingSetSize", ctypes.c_size_t),
                        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                        ("QuotaPagedPoolUsage", ctypes.c_size_t),
                        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                        ("PagefileUsage", ctypes.c_size_t),
                        ("PeakPagefileUsage", ctypes.c_size_t)]
        info = PMC()
        info.cb = ctypes.sizeof(PMC)
        kernel32 = ctypes.windll.kernel32
        handle = kernel32.OpenProcess(0x1000, False, self.proc.pid)
        try:
            ok = ctypes.windll.psapi.GetProcessMemoryInfo(
                handle, ctypes.byref(info), ctypes.sizeof(PMC))
        finally:
            kernel32.CloseHandle(handle)
        return info.WorkingSetSize if ok else 0
    def shot(self, path):
        from PIL import Image
        w, h = self.size()
        gdi = ctypes.windll.gdi32
        hdc = user32.GetWindowDC(self.hwnd)
        mem = gdi.CreateCompatibleDC(hdc)
        bmp = gdi.CreateCompatibleBitmap(hdc, w, h)
        gdi.SelectObject(mem, bmp)
        user32.PrintWindow(self.hwnd, mem, 2)

        class BITMAPINFOHEADER(ctypes.Structure):
            _fields_ = [("biSize", ctypes.c_uint32), ("biWidth", ctypes.c_int32),
                        ("biHeight", ctypes.c_int32), ("biPlanes", ctypes.c_uint16),
                        ("biBitCount", ctypes.c_uint16), ("biCompression", ctypes.c_uint32),
                        ("biSizeImage", ctypes.c_uint32), ("biXPelsPerMeter", ctypes.c_int32),
                        ("biYPelsPerMeter", ctypes.c_int32), ("biClrUsed", ctypes.c_uint32),
                        ("biClrImportant", ctypes.c_uint32)]

        bi = BITMAPINFOHEADER()
        bi.biSize = ctypes.sizeof(BITMAPINFOHEADER)
        bi.biWidth, bi.biHeight = w, -h
        bi.biPlanes, bi.biBitCount = 1, 32
        buf = ctypes.create_string_buffer(w * h * 4)
        gdi.GetDIBits(mem, bmp, 0, h, buf, ctypes.byref(bi), 0)
        gdi.DeleteObject(bmp)
        gdi.DeleteDC(mem)
        user32.ReleaseDC(self.hwnd, hdc)
        img = Image.frombuffer("RGBA", (w, h), buf, "raw", "BGRA", 0, 1)
        img.save(path)
        return path

    def log_text(self):
        try:
            return self.log_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            return ""

    def stop(self):
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(10)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        if self.log_file:
            self.log_file.close()
            self.log_file = None
