# Backend Rust: Arsitektur, Upgrade, dan Rollback (2.0.10)
Dokumen ini mencatat keputusan arsitektur biner `tmbilling-server` dan prosedur upgrade dari rilis lama ke 2.0.x.

## Keputusan arsitektur
- Satu biner Windows x86_64 `tmbilling-server.exe` berisi HTTP server, scheduler, tray, dan aset frontend yang di-embed dari `app-rust/app/static` + `app-rust/app/templates`.
- Big-bang: seluruh domain dilayani satu proses, tanpa layanan pendamping.
- Whitelist IP hanya berlaku untuk `/kasir/` dan `/api/v1/kasir/`; endpoint klien dan publik memakai aturan sendiri.
- Skema database adalah satu head kanonik (`app-rust/migrations/0001_schema_head.sql`) dengan migrasi aditif + snapshot otomatis sebelum menyentuh database lama.
- Autostart lewat shortcut di folder Startup yang dibuat installer server (`install_server.bat` / Inno Setup), bukan entri registry Run; integritas rilis memakai `SHA256SUMS.txt` (biner belum ditandatangani Authenticode).

## Perbedaan yang disadari saat upgrade
- Format cookie sesi baru: semua kasir dan member login sekali setelah upgrade.
- Relay RFB WebSocket berjalan di dalam biner; TightVNC tetap proses eksternal per PC.
- Backup cloud (Discord/WebDAV/Google Drive/NAS) memakai `ureq` (rustls) di dalam biner, termasuk tes koneksi HTTP sungguhan.
- PDF laporan memakai tata letak A4 generik; struk thermal tetap memakai payload JSON yang sama.
- Portal member memakai cookie `tm_member` (HMAC) dan endpoint `/api/v1/public/auth/*`.
- Waktu database disimpan UTC; tampilan mengikuti zona waktu pada pengaturan (default `Asia/Makassar`).

## Prosedur upgrade
1. Hentikan `tmbilling-server.exe` dan pastikan port 7015 bebas.
2. Salin `instance/warnet.db` (beserta `-wal`/`-shm` bila ada) ke `backups/`.
3. Ekstrak `TMBilling_Server_v2.0.10.zip` ke root direktori server, atau jalankan `app-rust/packaging/update.bat`.
4. Jalankan `tmbilling-server.exe`; migrasi aditif berjalan otomatis dan snapshot dibuat lebih dulu.
5. Buka `http://localhost:7015/api/health`, login kasir, lalu uji satu sesi billing dan satu transaksi POS.
6. Pembaruan berikutnya memakai tombol Migrasi & Update di dashboard atau `update.bat` dengan ZIP rilis.

- **Retensi uninstaller server:** uninstaller menghapus seluruh isi folder aplikasi (termasuk `app\static`), hanya mempertahankan `.env`, `instance\warnet.db*`, dan folder `backups`. Cadangkan data lain sebelum uninstall.

## Verifikasi
- `cargo test -j 2 -- --test-threads=2` — 17 suite contract + 6 suite unit (23 total) harus passed.
- `cargo build --release` — artefak `app-rust/target/release/tmbilling-server.exe`.
- Cek `version` di `/api/health` sama dengan `app-rust/Cargo.toml`.
- Smoke manual: login, buka sesi, tambah waktu, tutup sesi, transaksi POS, dan cetak struk.

## Kebijakan CSP
CSP selalu dikirim dalam mode enforce sebagai `Content-Security-Policy` ber-nonce; tidak ada saklar runtime maupun variabel `.env`.
Setiap `<script>` dan `<style>` inline di templat wajib memakai `nonce="{{ csp_nonce }}"`; tanpa nonce script diblokir browser.

1. Jalankan `tmbilling-server.exe`.
2. Verifikasi header: `curl -I http://127.0.0.1:7015/kasir/login` harus memuat `content-security-policy:` dan `reporting-endpoints:`, tanpa `content-security-policy-report-only:`.
3. Buka halaman kasir, member, paket, dan specs; pastikan log `target: "csp"` kosong.
4. Bila muncul pelanggaran, periksa `logs/csp-report.jsonl` (bagian berikut), tambal templat dengan nonce, lalu ulangi.

## Diagnostik pelanggaran CSP
Browser mengirim laporan ke `POST /api/v1/csp-report` (tanpa sesi, balasan `204`).

- Setiap laporan ditulis ke `logs/csp-report.jsonl`, satu objek JSON per baris: `{"waktu":"...","laporan":{...}}`.
- Kedua format diterima: `application/csp-report` (objek `csp-report`) dan `application/reports+json` (array `type: "csp-violation"`).
- Body lebih dari 65536 byte ditolak `413`; berkas diputar ke `csp-report.jsonl.1` setelah melewati 5 MB.
- Ringkasan 200 entri terakhir: `GET /api/v1/kasir/security/csp-report` (admin). Respons `{"success":true,"data":{"count":N,"items":[...],"file":"..."}}`.
- Header `Reporting-Endpoints: csp="/api/v1/csp-report"` ikut dikirim bersama CSP.
- Cara pakai: pakai aplikasi seperti biasa, lalu periksa berkas di atas bila ada laporan pelanggaran.

## TLS dan cookie Secure
Server hanya melayani HTTP: `app-rust/Cargo.toml` tidak memuat dependensi TLS server (`axum-server`/`rustls`), dan TLS hanya ada di fitur klien keluar `ureq` (yang menarik `rustls` secara transitif).
Cookie sesi di `app-rust/src/middleware/auth.rs` default-nya tidak memakai flag `Secure`; flag itu membuat login gagal di LAN yang memakai `http://`. Flag dapat diaktifkan lewat env `COOKIE_SECURE=1` (`config.rs` → `csrf::set_secure`, dipakai auth kasir & portal member) setelah seluruh akses dipaksa HTTPS.
Keputusan: TLS diterminasi reverse proxy (Caddy/nginx) di depan port 7015, atau trafik dibungkus WireGuard/VPN.

## Rollback
1. Hentikan `tmbilling-server.exe`.
2. Kembalikan snapshot otomatis `backups/pre-rust-<YYYYMMDD_HHMMSS>.db` (dibuat `VACUUM INTO` sebelum migrasi) atau salinan manual `backups/manual_pre_update.db` bila Anda membuatnya, menjadi `instance/warnet.db`.
3. Ekstrak ulang ZIP versi sebelumnya ke root direktori server.
4. Jalankan `tmbilling-server.exe` dan verifikasi `/api/health` serta satu transaksi uji.
