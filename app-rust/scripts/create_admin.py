#!/usr/bin/env python3
"""Buat atau reset akun admin TMBilling tanpa build binary (Python stdlib)."""

import getpass
import hashlib
import os
import secrets
import sqlite3
import string
import sys


def resolve_db_path() -> str:
    cwd = os.getcwd()
    script_parent = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    candidates = [
        os.path.join(cwd, "instance", "warnet.db"),
        os.path.join(cwd, "app-rust", "instance", "warnet.db"),
        os.path.join(script_parent, "instance", "warnet.db"),
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return candidates[2]


def hash_scrypt(password: str) -> str:
    chars = string.ascii_letters + string.digits
    salt = "".join(secrets.choice(chars) for _ in range(16))
    dk = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=32768,
        r=8,
        p=1,
        maxmem=64 * 1024 * 1024,
        dklen=64,
    )
    return f"scrypt:32768:8:1${salt}${dk.hex()}"


def main() -> int:
    username = input("username: ").strip()
    if not username:
        print("Error: username tidak boleh kosong", file=sys.stderr)
        return 1
    password = getpass.getpass("password: ")
    if not password:
        print("Error: password tidak boleh kosong", file=sys.stderr)
        return 1

    db_path = resolve_db_path()
    if not os.path.exists(db_path):
        print(f"Error: database tidak ditemukan di {db_path}", file=sys.stderr)
        return 1

    pw_hash = hash_scrypt(password)
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        row = cur.execute(
            "SELECT id FROM user WHERE LOWER(username) = LOWER(?) LIMIT 1",
            (username,),
        ).fetchone()
        if row:
            cur.execute(
                "UPDATE user SET password_hash = ?, role = 'admin', aktif = 1 WHERE id = ?",
                (pw_hash, row[0]),
            )
            print(f"Admin '{username}' (id={row[0]}) diperbarui di {db_path}")
        else:
            cur.execute(
                "INSERT INTO user (username, password_hash, nama_lengkap, role, aktif, dibuat_pada) "
                "VALUES (?, ?, 'Administrator', 'admin', 1, datetime('now'))",
                (username, pw_hash),
            )
            print(f"Admin '{username}' dibuat di {db_path}")
        conn.commit()
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
