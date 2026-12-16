"""Session-end, fit, dan hold E2E tests."""

import time

from PIL import Image

from tools.e2e.test_client import Base, OUT, diff_box, red_rows, wait_until, white_pixels

class SessionEndTest(Base):
    def assert_kiosk(self, tag):
        c = self.client
        wait_until(lambda: c.size()[0] > 1800, 20)
        shot = OUT / f"reset-{tag}.png"
        white = 0
        # Window is hidden briefly while it changes size, so poll until the kiosk paints.
        for _ in range(24):
            c.shot(str(shot))
            white = white_pixels(str(shot))
            if white > 1000:
                break
            time.sleep(0.25)
        self.assertGreater(white, 1000, "kiosk tidak kembali")

    def test_logout_modal_is_dropped(self):
        c = self.overlay()
        c.click(282, 150)
        time.sleep(0.5)
        self.close_session()
        self.assert_kiosk("logout")

    def test_afk_pin_modal_is_dropped(self):
        c = self.guest()
        c.click(98, 150)
        wait_until(lambda: c.size()[0] > 1800, 10)
        self.close_session()
        self.assert_kiosk("pin")

    def test_typing_after_session_end_hits_username(self):
        self.kiosk()
        self.login("budi", "rahasia123")
        wait_until(lambda: self.client.size()[0] < 800, 10)
        self.close_session()
        self.assert_kiosk("typename")
        before = self.client.shot(OUT / "typename-before.png")
        self.client.type_text("budi")
        after = self.client.shot(OUT / "typename-after.png")
        box = diff_box(before, after)
        self.assertTrue(box is not None and box[1] < 500 and box[3] < 500, box)
        self.client.press(0x09)
        self.client.type_text("rahasia123")
        self.client.press(0x0D)
        wait_until(lambda: self.client.size()[0] < 800, 10)

    def test_admin_fields_are_empty_after_session_end(self):
        self.kiosk()
        self.login("budi", "rahasia123")
        wait_until(lambda: self.client.size()[0] < 800, 10)
        self.close_session()
        self.assert_kiosk("adminfields")
        self.client.press(0x7A)
        time.sleep(0.4)
        before = self.client.shot(OUT / "adminuser-a.png")
        self.client.type_text("kasir")
        after = self.client.shot(OUT / "adminuser-b.png")
        box = diff_box(before, after)
        self.assertTrue(box is not None, "ketikan tidak tampil di modal admin")
        self.assertLess(box[1], 540, f"ketikan tidak masuk kolom username admin: {box}")

    def test_fullscreen_qris_is_dropped(self):
        c = self.overlay()
        c.click(285, 200)
        time.sleep(0.4)
        c.click(198, 395)
        wait_until(lambda: c.size()[0] > 1800, 10)
        self.close_session()
        self.assert_kiosk("qris")


class FitTest(Base):
    def test_overlay_window_is_card_sized(self):
        c = self.overlay("paket_15m")
        w, h = c.size()
        self.assertLessEqual(abs(w - 380), 1, (w, h))
        # Tinggi jendela = tinggi kartu: tidak ada area yang tidak dilukis.
        self.assertLessEqual(abs(h - 367), 1, (w, h))
        path = OUT / "fit-overlay.png"
        # Window bisa di-reveal sebelum frame baru dilukis: tunggu dinding kartu.
        for _ in range(20):
            c.shot(str(path))
            img = Image.open(path).convert("RGB")
            if img.getpixel((img.width - 2, img.height // 2)) != (5, 5, 5):
                break
            time.sleep(0.1)
        self.assertNotEqual(img.getpixel((img.width - 2, img.height // 2)), (5, 5, 5))

    def test_kiosk_matches_monitor(self):
        c = self.kiosk()
        w, h = c.size()
        self.assertLessEqual(abs(w - 1920), 1, (w, h))
        self.assertLessEqual(abs(h - 1080), 1, (w, h))


class HoldTest(Base):
    # Kartu overlay hilang dulu; layar hitam 500 ms; baru isi modal dilukis.

    def assert_black_then_content(self, early, late, minimum, card):
        # Kartu disembunyikan, jendela membesar, lalu hitam sampai isi dilukis.
        wait_until(lambda: tuple(self.client.size()) == (1920, 1080), 2)
        self.client.shot(str(early))
        self.assertLess(white_pixels(str(early)), 500, "isi modal muncul sebelum 500 ms")
        for _ in range(12):
            time.sleep(0.1)
            self.client.shot(str(late))
            if white_pixels(str(late)) >= minimum:
                break
        self.assertEqual(tuple(self.client.size()), (1920, 1080))
        self.assertGreaterEqual(white_pixels(str(late)), minimum, "isi modal tidak muncul setelah hold")

    def test_qris_fullscreen_paints_black_before_image(self):
        self.client = self.overlay("paket_15m")
        self.client.click(285, 200)
        time.sleep(0.4)
        self.client.click(198, 395)
        early = OUT / "hold-qris-early.png"
        self.client.shot(str(early))
        self.assert_black_then_content(early, OUT / "hold-qris-late.png", 6000, (380, 486))

    def test_logout_modal_paints_black_first(self):
        self.client = self.overlay("paket_15m")
        self.client.click(282, 150)
        early = OUT / "hold-logout-early.png"
        wait_until(lambda: tuple(self.client.size()) == (1920, 1080), 2)
        self.client.shot(str(early))
        self.assertLess(white_pixels(str(early)), 500, "dialog Logout muncul sebelum 500 ms")
        late = OUT / "hold-logout-late.png"
        for _ in range(12):
            time.sleep(0.1)
            self.client.shot(str(late))
            if len(red_rows(str(late))) > 0:
                break
        self.assertEqual(tuple(self.client.size()), (1920, 1080))
        self.assertGreater(len(red_rows(str(late))), 0, "dialog Logout tidak muncul setelah hold")
