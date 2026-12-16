"""Seed and query helpers mixed into the E2E Server fixture."""

from .fixture_common import local_net


class ServerSeedMixin:
    def seed_warnet(self):
        out = {}
        status, body = self.post("/api/v1/kasir/grup", {"nama": "Reguler", "tarif_per_jam": 5000})
        assert status == 201, ("grup", status, body)
        status, body = self.get("/api/v1/kasir/grup/")
        out["grup"] = body["grup"][0]["id"]

        for key, nama, menit, harga in (
            ("paket_1m", "Paket 1 Menit", 1, 1000),
            ("paket_15m", "Paket 15 Menit", 15, 5000),
        ):
            status, body = self.post(
                "/api/v1/kasir/paket",
                {"nama": nama, "durasi_menit": menit, "harga": harga},
            )
            assert status == 201, ("paket", status, body)
            out[key] = body["id"]

        status, body = self.post("/api/v1/kasir/pc", {
            "kode": "PC-01", "ip_address": local_net()[0],
            "mac_address": "", "grup_id": out["grup"],
        })
        assert status == 201, ("pc", status, body)
        out["pc"] = body["pc"]["id"]

        status, body = self.post("/api/v1/kasir/member", {
            "username": "budi", "password": "rahasia123", "nama_lengkap": "Budi",
            "email": "budi@warnet.id", "no_hp": "081234567890",
            "grup_id": out["grup"],
        })
        assert status == 201, ("member", status, body)
        out["member_id"] = self.member_id("budi")

        status, body = self.post("/api/v1/kasir/shift/start", {"modal_awal": 0})
        assert status in (200, 201), ("shift", status, body)

        status, body = self.post("/api/v1/kasir/member/tambah-waktu", {
            "member_id": out["member_id"],
            "selections": [{"paket_id": out["paket_15m"], "jumlah": 1}],
            "metode_pembayaran": "tunai",
        })
        assert status == 200, ("topup", status, body)

        status, body = self.put(
            "/api/v1/kasir/settings/auto-shutdown", {"timer_seconds": 30}
        )
        assert status == 200, ("auto-shutdown", status, body)
        return out

    def member_id(self, username):
        status, body = self.get("/api/v1/kasir/member/")
        rows = body.get("members") or body.get("member") or body.get("data") or []
        return next(m["id"] for m in rows if m.get("username") == username)

    def pc_row(self, kode="PC-01"):
        status, body = self.get("/api/v1/kasir/pc/")
        rows = body.get("pc_list") or body.get("pcs") or body.get("data") or []
        return next(p for p in rows if p.get("kode") == kode)

    def active_session(self, kode="PC-01"):
        row = self.pc_row(kode)
        return row.get("sesi_id")

    def open_guest_session(self, paket_id, nama="tamu"):
        status, body = self.post("/api/v1/kasir/sesi/buka-guest", {
            "pc_kode": "PC-01", "paket_id": paket_id, "nama_guest": nama,
            "metode_pembayaran": "tunai",
        })
        assert status in (200, 201), ("buka-guest", status, body)
        return body.get("sesi_id")

    def set_setting(self, key, value):
        return self.put(f"/api/v1/kasir/settings/{key}", {"value": value})

    def open_member_session(self, paket_id, username="budi"):
        status, body = self.post("/api/v1/kasir/sesi/buka-member", {
            "pc_kode": "PC-01", "paket_id": paket_id,
            "username": username, "metode_pembayaran": "saldo",
        })
        assert status in (200, 201), ("buka-member", status, body)
        return body.get("sesi", {}).get("id") or body.get("sesi_id")
