"""Throwaway TMBilling server fixture."""

import http.cookiejar
import json
import os
import shutil
import subprocess
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

from .fixture_common import CLIENT_KEY, SERVER_EXE, free_port, wait_until
from .fixture_server_seed import ServerSeedMixin


class Server(ServerSeedMixin):
    def __init__(self):
        self.dir = Path(tempfile.mkdtemp(prefix="tm-e2e-"))
        self.port = free_port()
        self.base_url = f"http://127.0.0.1:{self.port}"
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies)
        )
        self.proc = None
        self.password = ""
        self.log = None

    def csrf_token(self):
        for c in self.cookies:
            if c.name == "csrf_token":
                return c.value
        return ""

    def request(self, method, path, body=None, headers=None):
        data = None
        hdrs = {"Accept": "application/json"}
        if body is not None:
            data = json.dumps(body).encode()
            hdrs["Content-Type"] = "application/json"
        token = self.csrf_token()
        if token:
            hdrs["X-CSRFToken"] = token
        if headers:
            hdrs.update(headers)
        req = urllib.request.Request(
            self.base_url + path, data=data, headers=hdrs, method=method
        )
        try:
            with self.opener.open(req, timeout=15) as r:
                raw, status = r.read(), r.status
        except urllib.error.HTTPError as e:
            raw, status = e.read(), e.code
        try:
            payload = json.loads(raw or b"null")
        except ValueError:
            payload = {"raw": raw[:200].decode("utf-8", "replace")}
        return status, payload

    def get(self, path):
        return self.request("GET", path)

    def post(self, path, body=None):
        return self.request("POST", path, body if body is not None else {})

    def put(self, path, body=None):
        return self.request("PUT", path, body if body is not None else {})

    def start(self):
        env = os.environ.copy()
        env["PORT"] = str(self.port)
        env["TM_NOTES_DIR"] = str(self.dir / "notes")
        (self.dir / ".env").write_text(
            f"SECRET_KEY=e2e-secret\nCLIENT_API_KEY={CLIENT_KEY}\n", encoding="utf-8"
        )
        self.log = open(self.dir / "server.log", "w", encoding="utf-8")
        self.proc = subprocess.Popen(
            [str(SERVER_EXE)], cwd=str(self.dir), env=env,
            stdout=self.log, stderr=subprocess.STDOUT,
        )
        wait_until(self._healthy, 40)
        info = self.dir / "initial_admin.txt"
        wait_until(lambda: info.exists(), 10)
        for line in info.read_text(encoding="utf-8").splitlines():
            if line.startswith("Password:"):
                self.password = line.split(":", 1)[1].strip()
        self.get("/kasir/login")
        status, body = self.post(
            "/api/v1/kasir/auth/login",
            {"username": "admin", "password": self.password},
        )
        assert status == 200, (status, body)
        return self

    def _healthy(self):
        try:
            return self.request("GET", "/api/health")[0] == 200
        except Exception:
            return False

    def stop(self):
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(10)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        if self.log:
            self.log.close()
            self.log = None

    def restart(self):
        self.stop()
        return self.start()

    def cleanup(self):
        self.stop()
        shutil.rmtree(self.dir, ignore_errors=True)

    def log_text(self):
        try:
            return (self.dir / "server.log").read_text(encoding="utf-8", errors="replace")
        except OSError:
            return ""
