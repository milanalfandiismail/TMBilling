import argparse
import os
import subprocess
import time

try:
    from .harness_capture import OUT
    from .harness_suites import kiosk_suite, overlay_suite
except ImportError:
    from harness_capture import OUT
    from harness_suites import kiosk_suite, overlay_suite


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--server", default=r"C:/Project GIT/TMBilling/app-rust/target/release/tmbilling-server.exe")
    ap.add_argument("--server-dir", default=r"C:/Project GIT/TMBilling/app-rust")
    ap.add_argument("--client", default=r"C:/Project GIT/TMBilling/WarnetAgent/TMBilling/target/debug/TMBilling.exe")
    ap.add_argument("--url", default="http://127.0.0.1:7015")
    ap.add_argument("--key", default=os.environ.get("TM_CLIENT_KEY", "TM2026"))
    ap.add_argument("--no-server", action="store_true")
    args = ap.parse_args()

    srv = None
    if not args.no_server:
        srv = subprocess.Popen([args.server], cwd=args.server_dir,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(3)
    results = []
    try:
        results += overlay_suite(args.client)
        results += kiosk_suite(args.client, args.url, args.key)
    finally:
        if srv:
            srv.terminate()

    ok = 0
    for name, passed, shot, img in results:
        img.save(os.path.join(OUT, shot))
        print(("LULUS " if passed else "GAGAL ") + name)
        ok += 1 if passed else 0
    print("\n%d/%d lulus, screenshot di %s" % (ok, len(results), OUT))
    return 0 if ok == len(results) else 1
