"""End-to-end checks against a throwaway server and the real client binary."""

import ctypes
import time
import unittest
from pathlib import Path

from PIL import Image, ImageChops

from tools.e2e.fixture import CLIENT_KEY, Client, Server, local_net, wait_until

OUT = Path("X:/Temp/opencode/e2e-out")
user32 = ctypes.windll.user32


def white_pixels(path):
    img = Image.open(path).convert("RGB")
    w, h = img.size
    px = img.load()
    n = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if r > 200 and g > 200 and b > 200:
                n += 1
    return n


def settled_white_rows(client, tag, wait=1.5, frac=0.9):
    """Jumlah baris terpanjang yang nyaris seluruh lebarnya putih, setelah
    transisi mendarat. Area yang tidak pernah dilukis gpui tertinggal putih
    sampai ada WM_PAINT dari luar; konten QRIS putih tidak memenuhi lebar."""
    time.sleep(wait)
    path = OUT / f"{tag}.png"
    client.shot(str(path))
    img = Image.open(path).convert("RGB")
    w, h = img.size
    px = img.load()
    run_len = best = 0
    for y in range(h):
        white = sum(1 for x in range(0, w, 2) if all(c > 235 for c in px[x, y]))
        if white >= frac * (w / 2):
            run_len += 1
            best = max(best, run_len)
        else:
            run_len = 0
    return best


def accent_pixels(path):
    img = Image.open(path).convert("RGB")
    w, h = img.size
    px = img.load()
    n = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if g > 150 and r < 120 and b > 100:
                n += 1
    return n


def red_rows(path, y0=0, y1=None):
    img = Image.open(path).convert("RGB")
    w, h = img.size
    y1 = y1 or h
    px = img.load()
    rows = []
    for y in range(y0, y1):
        n = sum(1 for x in range(w) if px[x, y][0] > 150 and px[x, y][1] < 110 and px[x, y][2] < 110)
        if n > 6:
            rows.append(y)
    return rows


def field_crop(path, box=(60, 430, 400, 470)):
    return Image.open(path).convert("RGB").crop(box).tobytes()


def diff_box(before, after):
    a, b = Image.open(before).convert("RGB"), Image.open(after).convert("RGB")
    if a.size != b.size:
        return None
    return ImageChops.difference(a, b).getbbox()


def blink_x(before, after, box):
    a = Image.open(before).convert("RGB").crop(box)
    b = Image.open(after).convert("RGB").crop(box)
    d = ImageChops.difference(a, b).getbbox()
    return None if d is None else d[0]


class Base(unittest.TestCase):
    def setUp(self):
        OUT.mkdir(parents=True, exist_ok=True)
        self.server = Server().start()
        self.ids = self.server.seed_warnet()
        self.client = None

    def tearDown(self):
        if self.client:
            self.client.stop()
        self.server.cleanup()

    def kiosk(self, env=None):
        self.client = Client().start(self.server, env=env, args=("--size", "1920x1080"))
        wait_until(lambda: "[poll] ok" in self.client.log_text(), 25)
        return self.client

    def login(self, user="budi", password="rahasia123"):
        c = self.client
        c.click(280, 442)
        c.type_text(user)
        c.click(280, 528)
        c.type_text(password)
        c.click(280, 610)

    def overlay(self, paket="paket_15m", env=None):
        self.kiosk(env=env)
        self.server.open_member_session(self.ids[paket])
        wait_until(lambda: self.client.size()[0] < 800, 30)
        wait_until(self.client.visible, 5)
        return self.client

    def guest(self, paket="paket_15m", env=None):
        OUT.mkdir(parents=True, exist_ok=True)
        self.kiosk(env=env)
        self.server.open_guest_session(self.ids[paket])
        wait_until(lambda: self.client.size()[0] < 800, 30)
        wait_until(self.client.visible, 5)
        return self.client

    def close_session(self):
        sesi = self.server.active_session()
        self.assertIsNotNone(sesi, "tidak ada sesi aktif")
        self.server.post(f"/api/v1/kasir/sesi/tutup/{sesi}")
