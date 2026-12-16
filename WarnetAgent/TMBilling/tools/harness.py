"""Harness interaksi klien TMBilling (Windows, tanpa dependency baru).

Menjalankan server asli di latar, lalu klien dalam dua mode:
  --overlay demo untuk semua kontrol kartu overlay, kiosk nyata untuk form login.
Semua hasil disimpan sebagai PNG di X:\Temp\opencode\harness\.
"""
import sys

try:
    from .harness_capture import (
        BMI,
        OUT,
        RECT,
        accent_box,
        click,
        click_abs,
        find_window,
        g,
        grab,
        key,
        rect,
        start_client,
        u,
        white_pct,
        width,
    )
    from .harness_cli import main
    from .harness_suites import kiosk_suite, overlay_suite
except ImportError:
    from harness_capture import (
        BMI,
        OUT,
        RECT,
        accent_box,
        click,
        click_abs,
        find_window,
        g,
        grab,
        key,
        rect,
        start_client,
        u,
        white_pct,
        width,
    )
    from harness_cli import main
    from harness_suites import kiosk_suite, overlay_suite

__all__ = [
    "BMI",
    "OUT",
    "RECT",
    "accent_box",
    "click",
    "click_abs",
    "find_window",
    "g",
    "grab",
    "key",
    "kiosk_suite",
    "main",
    "overlay_suite",
    "rect",
    "start_client",
    "u",
    "white_pct",
    "width",
]

if __name__ == "__main__":
    sys.exit(main())
