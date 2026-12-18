import time

try:
    from .harness_capture import click, click_abs, grab, key, rect, start_client, white_pct, width
except ImportError:
    from harness_capture import click, click_abs, grab, key, rect, start_client, white_pct, width


def overlay_suite(exe):
    cases = []
    p, h = start_client(exe, ["--overlay"], {"TM_DEV_SAFE": "1"})
    try:
        img = grab(h); cases.append(("overlay tampil kecil", width(h) < 500, "overlay_start.png", img))
        click(h, 0.75, 0.512)
        img = grab(h); cases.append(("klik Logout buka modal", width(h) > 1000, "overlay_logout.png", img))
        cx, cy = width(h) // 2, (rect(h).b - rect(h).t) // 2
        click_abs(h, cx + 45, cy + 50, 1.8)
        img = grab(h); cases.append(("Batal menutup modal", width(h) < 500, "overlay_batal.png", img))
        click(h, 0.25, 0.512)
        img = grab(h); cases.append(("klik Lock buka PIN", width(h) > 1000, "overlay_pin.png", img))
        key(h, 0x1B)
        img = grab(h); cases.append(("PIN bertahan saat Escape", width(h) > 1000, "overlay_pin_esc.png", img))
        p.terminate(); p, h = start_client(exe, ["--overlay"], {"TM_DEV_SAFE": "1"})
        click(h, 0.50, 0.775)
        img = grab(h); cases.append(("tab Alat tanpa layar putih", white_pct(img) < 3, "overlay_alat.png", img))
        click(h, 0.83, 0.775)
        img = grab(h); cases.append(("tab QRIS tanpa layar putih", white_pct(img) < 3, "overlay_qris.png", img))
    finally:
        p.terminate()
    return cases


def kiosk_suite(exe, server_url, api_key):
    cases = []
    p, h = start_client(exe, [], {"TM_DEV_SAFE": "1", "TM_SERVER_URL": server_url, "TM_CLIENT_KEY": api_key})
    try:
        img = grab(h); cases.append(("kiosk layar penuh", width(h) >= 1900, "kiosk.png", img))
        # form kosong: modal admin dipakai karena posisinya deterministik
        p.terminate(); p, h = start_client(exe, [], {"TM_DEV_SAFE": "1", "TM_SERVER_URL": server_url,
                                                     "TM_CLIENT_KEY": api_key, "TM_MODAL": "admin"})
        cx, cy = width(h) // 2, (rect(h).b - rect(h).t) // 2
        click_abs(h, cx + 184, cy + 120, 1.2)
        img = grab(h)
        red = sum(1 for r, g, b in img.getdata() if r > 180 and g < 90 and b < 90)
        cases.append(("Masuk kosong menampilkan galat", red > 200, "kiosk_error.png", img))
        key(h, 0x7A)
        img = grab(h); cases.append(("F11 tanpa crash", width(h) >= 1900, "kiosk_f11.png", img))
    finally:
        p.terminate()
    return cases
