"""Auth, overlay, host, kiosk UI, AFK, dan shutdown E2E tests."""

import subprocess
import time

from PIL import Image

from tools.e2e.test_client import (
    Base,
    CLIENT_KEY,
    OUT,
    accent_pixels,
    local_net,
    red_rows,
    user32,
    wait_until,
    white_pixels,
)

class AuthTest(Base):
    def test_identify_registers_pc(self):
        self.kiosk()
        self.assertIn('identify valid=true pc=Some("PC-01")', self.client.log_text())

    def test_login_moves_to_overlay(self):
        self.kiosk()
        self.login()
        wait_until(lambda: self.client.size()[0] < 800, 25)
        w, h = self.client.size()
        self.assertEqual((w, h), (380, 367))
        wait_until(lambda: self.server.active_session() is not None, 10)

    def test_wrong_password_shows_banner(self):
        self.kiosk()
        self.login(password="salahbanget")
        time.sleep(4)
        shot = OUT / "wrong-password.png"
        self.client.shot(str(shot))
        self.assertTrue(red_rows(str(shot)), "banner error tidak muncul")
        self.assertGreater(self.client.size()[0], 800, "kiosk tidak boleh pindah layar")

    def test_empty_submit_shows_banner(self):
        self.kiosk()
        self.client.click(280, 610)
        time.sleep(2)
        shot = OUT / "empty-submit.png"
        self.client.shot(str(shot))
        self.assertTrue(red_rows(str(shot)))

    def test_f11_opens_admin_modal_on_kiosk(self):
        self.kiosk()
        self.client.press(0x7A)  # F11
        time.sleep(1.5)
        shot = OUT / "f11.png"
        self.client.shot(str(shot))
        img = Image.open(shot).convert("RGB")
        self.assertEqual(img.size, (1920, 1080))
        # dialog admin punya border accent di sekitar input password
        self.assertGreater(accent_pixels(str(shot)), 100, "modal admin tidak terlihat")


class OverlayTest(Base):
    def test_tabs_have_no_white_flash(self):
        self.overlay()
        for name, x in (("alat", 190), ("qris", 285), ("sesi", 95)):
            self.client.click(x, 200)
            time.sleep(0.6)
            shot = OUT / f"tab-{name}.png"
            self.client.shot(str(shot))
            self.assertLess(white_pixels(str(shot)), 12000, f"tab {name} punya area putih")

    def test_logout_opens_confirm(self):
        self.overlay()
        before = OUT / "ov-before.png"
        self.client.shot(str(before))
        self.client.click(282, 150)
        time.sleep(1.0)
        after = OUT / "ov-logout.png"
        self.client.shot(str(after))
        self.assertGreater(Image.open(after).size[0], 1000, "modal logout harus fullscreen")
        self.client.click(1019, 607)  # Batal
        wait_until(lambda: self.client.size()[0] < 800, 10)

    def test_lock_pin_modal_ignores_escape(self):
        self.overlay()
        self.client.click(98, 150)
        time.sleep(1.0)
        self.assertGreater(self.client.size()[0], 1000, "modal PIN harus fullscreen")
        user32.SetForegroundWindow(self.client.hwnd)
        self.client.press(0x1B)
        time.sleep(0.8)
        self.assertGreater(self.client.size()[0], 1000, "Escape tidak boleh menutup PIN")


class HostTest(Base):
    def test_window_is_topmost(self):
        c = self.overlay()
        GWL_EXSTYLE, WS_EX_TOPMOST = -20, 0x00000008
        style = user32.GetWindowLongW(c.hwnd, GWL_EXSTYLE)
        self.assertTrue(style & WS_EX_TOPMOST)

    def test_single_instance(self):
        c = self.kiosk()
        from tools.e2e.fixture import CLIENT_EXE
        p = subprocess.run([str(CLIENT_EXE)], capture_output=True, timeout=30)
        self.assertEqual(p.returncode, 0)
        self.assertTrue(user32.IsWindow(c.hwnd))


class KioskUiTest(Base):
    def test_qris_tile_opens_fullscreen(self):
        c = self.kiosk()
        before = c.size()
        c.click(849, 495)
        time.sleep(1.2)
        shot = OUT / "qris-full.png"
        c.shot(str(shot))
        self.assertGreaterEqual(Image.open(shot).size[0], before[0])
        # scrim penuh: hampir seluruh layar berwarna #050505
        img = Image.open(shot).convert("RGB")
        px = img.load()
        dark = sum(1 for y in range(0, img.size[1], 8) for x in range(0, img.size[0], 8)
                   if px[x, y] == (5, 5, 5))
        total = (img.size[1] // 8) * (img.size[0] // 8)
        self.assertGreater(dark / total, 0.5, "QRIS fullscreen tidak menutup layar")

    def test_server_down_keeps_kiosk_alive(self):
        c = self.kiosk()
        self.server.stop()
        wait_until(lambda: "error" in c.log_text().lower(), 20)
        self.assertGreater(c.size()[0], 800)
        self.assertIsNone(c.proc.poll(), "klien tidak boleh mati saat server mati")


class AfkTest(Base):
    def test_afk_locks_screen_and_credentials_unlock(self):
        c = self.overlay()
        status, body = self.server.request(
            "POST", "/api/v1/public/client/afk-lock",
            {"ip_address": local_net()[0], "mac_address": ""},
            {"X-Client-Key": CLIENT_KEY},
        )
        self.assertIn(status, (200, 201), body)
        wait_until(lambda: c.size()[0] > 1000, 15)
        c.type_text("rahasia123")
        c.press(0x0D)
        wait_until(lambda: c.size()[0] < 800, 15)


class ShutdownTest(Base):
    def test_idle_pc_runs_shutdown_countdown(self):
        c = self.kiosk(env={"TM_NO_POWER": "1"})
        wait_until(lambda: "[power] /s" in c.log_text(), 60)
        self.assertIn("[power] /s (dinonaktifkan)", c.log_text())
