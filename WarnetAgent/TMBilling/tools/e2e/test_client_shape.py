"""Shape, flash, dan input E2E tests."""

import time

from tools.e2e import transition_probe as shapes
from tools.e2e.flash_probe import burst, report, settled_white
from tools.e2e.test_client import (
    Base,
    OUT,
    blink_x,
    field_crop,
    settled_white_rows,
    wait_until,
)

class ShapeTest(Base):
    """Transisi kiosk<->overlay tidak boleh menampilkan frame setengah jadi."""

    def test_login_to_overlay_has_no_bad_frame(self):
        c = self.kiosk()
        refs = shapes.reference(c, (1920, 1080), "kiosk")
        frames = shapes.sample(
            c,
            lambda: self.login("budi", "rahasia123"),
            "kiosk-overlay",
            start_size=(1920, 1080),
        )
        wait_until(lambda: c.size()[0] < 800, 30)
        refs.update(shapes.reference(c, (380, 367), "card"))
        assert shapes.report(frames, refs) == []

    def test_session_end_to_kiosk_has_no_bad_frame(self):
        c = self.overlay()
        refs = shapes.reference(c, (380, 367), "card")
        frames = shapes.sample(
            c,
            self.close_session,
            "overlay-kiosk",
            start_size=(380, 367),
            ms=8000,
        )
        wait_until(lambda: c.size()[0] > 1000, 30)
        refs.update(shapes.reference(c, (1920, 1080), "kiosk"))
        assert shapes.report(frames, refs) == []


class FlashTest(Base):
    """Tidak boleh ada frame putih transien saat bentuk jendela berubah."""

    def test_transitions_show_no_white_flash(self):
        c = self.overlay()
        settled = {}

        def settle(tag):
            time.sleep(0.5)
            settled[tuple(c.size())] = settled_white(c, tag)

        settle("card")
        total = 0

        def run(name, action, ms=1200):
            nonlocal total
            frames = burst(c, action, name, ms)
            time.sleep(0.6)
            final = settled_white(c, name)
            settled[tuple(c.size())] = final
            total += report(name, frames, settled, final)
            time.sleep(0.5)

        run("e2e-tab-alat", lambda: c.click(190, 200))
        run("e2e-tab-qris", lambda: c.click(285, 200))
        run("e2e-tab-sesi", lambda: c.click(95, 200))
        run("e2e-modal-logout", lambda: c.click(282, 150))
        run("e2e-modal-close", lambda: c.click(1019, 607))
        c.click(285, 200)
        time.sleep(0.5)
        run("e2e-qris-full", lambda: c.click(198, 395), 1600)
        c.click(960, 540)
        time.sleep(0.5)
        run("e2e-session-end", self.close_session, 2500)

        def relogin():
            c.click(280, 442)
            c.type_text("budi")
            c.click(280, 532)
            c.type_text("rahasia123")
            c.click(280, 610)

        run("e2e-login", relogin, 2500)
        self.assertEqual(total, 0, "ada frame putih saat transisi")

    def test_fullscreen_modal_settles_fully_painted(self):
        c = self.overlay()
        c.click(282, 150)
        self.assertLess(settled_white_rows(c, "settle-modal"), 4)

    def test_tab_switch_settles_fully_painted(self):
        c = self.overlay()
        c.click(190, 200)
        self.assertLess(settled_white_rows(c, "settle-alat"), 4)
        c.click(285, 200)
        self.assertLess(settled_white_rows(c, "settle-qris"), 4)


class InputTest(Base):
    def test_tab_moves_from_username_to_password(self):
        c = self.kiosk()
        c.click(280, 442)
        c.type_text("budi")
        c.press(0x09)
        c.type_text("rahasia123")
        c.press(0x0D)
        wait_until(lambda: c.size()[0] < 800, 20)
        self.assertLess(c.size()[0], 800)

    def test_caret_blinks_in_focused_field(self):
        c = self.kiosk()
        c.click(280, 442)
        time.sleep(0.3)
        shapes = set()
        for i in range(8):
            path = OUT / f"caret-{i}.png"
            c.shot(str(path))
            shapes.add(field_crop(str(path)))
            time.sleep(0.15)
        self.assertGreaterEqual(len(shapes), 2, "caret tidak berkedip")

    def test_caret_leads_placeholder(self):
        c = self.kiosk()
        box = (60, 430, 400, 470)
        shots = []
        for i in range(8):
            path = OUT / f"caret-lead-{i}.png"
            c.shot(str(path))
            shots.append(path)
            time.sleep(0.15)
        offsets = [blink_x(a, b, box) for a, b in zip(shots, shots[1:])]
        visible = [x for x in offsets if x is not None]
        self.assertTrue(visible, "caret tidak terlihat berkedip")
        self.assertLessEqual(min(visible), 30, offsets)
