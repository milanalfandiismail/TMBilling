# app-rust — Backend Rust TMBilling 2.0.10
Biner tunggal `tmbilling-server.exe`: backend produksi TMBilling sejak 2.0.0.
Versi aktif dibaca dari `app-rust/Cargo.toml` (saat ini `2.0.10`) dan menjadi satu-satunya sumber versi backend.
## Status
- Backend aktif TMBilling 2.0.10: biner tunggal `tmbilling-server.exe` menangani HTTP, sesi, billing, VNC relay, dan scheduler dalam satu proses.
- Frontend di-embed saat build dari `app-rust/app/static/` dan `app-rust/app/templates/` (aset crate `app-rust`, bukan aplikasi terpisah).
- Tidak ada runtime atau server lain yang perlu dijalankan.
## Prasyarat
- Windows x86_64.
- Rust stable toolchain MSVC + Visual Studio Build Tools (menyediakan `link.exe`).
- Node.js 20+ hanya bila membangun ulang CSS (`npm run build:css`).
## Build & Test
```bat
cd app-rust
cargo build --release
```
Hasil: `app-rust\target\release\tmbilling-server.exe`.
```bat
cargo test -j 2 -- --test-threads=2
```
Suite: 17 target kontrak di `tests/contract/` dan 6 target unit di `tests/unit/` (23 total).
## Menjalankan Server
```bat
tmbilling-server.exe
```
- Mendengarkan `0.0.0.0:7015`.
- Jalan pertama membuat `.env` (dengan `SECRET_KEY` acak), `instance/`, dan akun admin acak yang dicetak ke `initial_admin.txt` di root aplikasi.
- `--init` menyiapkan instance tanpa langsung melayani request.
- `--apply-update <zip> <dir>` hanya menukar berkas dari paket pembaruan (dipakai `update.bat`).
- Tray icon berjalan di proses yang sama; satu instance dijaga `instance/server.lock`.
## Peta Modul
| Path | Isi |
|---|---|
| `src/main.rs` | Entry point, mode CLI, bootstrap, bind port, scheduler + tray. |
| `src/app.rs` | Router axum: 7 registrasi `.route(`; total 251 di `app.rs`, `app_routes.rs`, `app_routes_public.rs`, dan `services/vnc/vnc_service.rs`; guard CSRF/whitelist, aset statis. |
| `src/state.rs` | `AppState`: pool sqlx, cache in-memory, antrean perintah, `write()` (gerbang tulis tunggal). |
| `src/routes/` | 26 domain, 63 file: handler HTTP tipis. |
| `src/services/` | 26 domain, 67 file: seluruh aturan bisnis. |
| `src/repositories/` | 18 file: query SQL. |
| `src/models/` | 14 file (13 model + `mod.rs`) + `to_json()`. |
| `src/middleware/` | `auth` (sesi + guard), `csrf`, `whitelist` (IP), `security` (CSP + nonce). |
| `src/cache/` | 7 store in-memory: online, pc_network, settings, telemetry, uptime, command, mismatch. |
| `src/db/` | `open`, `migrate::ensure_schema`, `write_lock`. |
| `src/utils/` | `time`, `logger`, `http`, `validators`, `idempotency`, `instance`, `constants`, `helpers`. |
| `src/scheduler.rs` | Tick 60 detik: flush uptime, deteksi blackout, cleanup sesi, reap VNC, backup harian, prune uptime 366 hari. |
| `src/templates.rs`, `src/assets.rs` | Minijinja + rust-embed; `cache_version()` menghitung hash aset untuk `?v=`. |
| `src/tray.rs`, `src/update.rs` | Tray Windows dan penukaran berkas pembaruan. |
| `migrations/0001_schema_head.sql` | Skema head 24 tabel + 33 indeks relasional & performa + `0001_schema.json` untuk parity test. |
| `packaging/` | `install.bat` (salin biner + autostart `HKCU\...\Run`) dan `update.bat`. |
## Keamanan & Sesi
- Cookie sesi `tm_session` = base64url(JSON) + HMAC-SHA256 dengan `SECRET_KEY`, TTL 24 jam; user dimuat ulang tiap request sehingga akun nonaktif/role berubah langsung ditolak.
- CSRF double-submit: cookie `csrf_token` (Max-Age 86400) vs header `X-CSRFToken`; dilewati untuk `GET/HEAD/OPTIONS` dan request Bearer client agent. Halaman kasir menerbitkan ulang cookie bila hilang.
- IP whitelist hanya menjaga `/kasir/` dan `/api/v1/kasir/`; `CF-Connecting-IP`/`X-Forwarded-For` dipercaya hanya dari peer loopback.
- `admin_only` untuk operasi admin, `shift_required` untuk endpoint uang/sesi (kasir wajib punya shift `AKTIF`).
- Semua jalur tulis memakai `state.write()` (satu lock global) untuk SQLite.
## Database & Migrasi
- SQLite mode WAL di `instance/warnet.db`; waktu disimpan UTC, ditampilkan dengan zona setting (default `Asia/Makassar`).
- Skema head kanonik ada di `migrations/0001_schema_head.sql`. DB lama hanya ditambah tabel/kolom/index yang kurang, lalu distempel `HEAD_REVISION = "a2b3c4d5e6f7"`.
- Snapshot otomatis dibuat sebelum DB lama disentuh; tidak ada operasi drop, dan database lama tetap bisa dibuka.
- Backup/restore memakai snapshot SQLite dan menolak arsip yang bukan database TMBilling.
## Rilis, Instalasi, dan Update
```bat
cargo build --release
```
Artefak rilis utama dibuat oleh `installer/build_release.bat` ke `installer/output/release/`: `TMBilling_Server_Setup_v<versi>.exe`, `TMBilling_Client_Setup_v<versi>.exe`, `TMBilling_Server_v<versi>.zip`, `TMBilling_Client_v<versi>.zip`, `TMBilling.exe`, dan `SHA256SUMS.txt`.
- Instalasi dari checkout: jalankan `installer/build_manual_server.bat` (atau compile `installer/TMBilling-Server.iss` via Inno Setup 6), atau salin `target\release\tmbilling-server.exe` ke `app-rust/packaging/` lalu jalankan `install.bat`.
- Instalasi dari ZIP rilis: ekstrak paket server lalu jalankan `install_server.bat` di root hasil ekstrak (paket klien memakai `install_client.bat`).
- Inisialisasi admin non-interaktif: `tmbilling-server.exe --init-admin <username> <password>` (otomatis membuat `.env` & `instance/warnet.db` bila belum ada).
- Pembaruan: `update.bat "TMBilling_Server_vX.zip"` → `tmbilling-server.exe --apply-update`. Berkas `.env`, `instance/`, dan `backups/` tidak ditimpa.
- Update klien (WarnetAgent): taruh `TMBilling.exe` baru di `<folder server>/client-update/`, lalu klik kanan PC di dashboard → **Update Klien**.
## Troubleshooting
| Gejala | Penyebab / tindakan |
|---|---|
| Gagal bind | Port 7015 sudah dipakai proses lain; hentikan `tmbilling-server.exe` lama. |
| "Access is denied (os error 5)" saat build | Biner sedang berjalan; hentikan dulu prosesnya. |
| Instance terkunci | `instance/server.lock` milik proses yang masih hidup; hapus hanya bila proses benar-benar mati. |
| Login pertama tidak diketahui | Lihat `initial_admin.txt` di root aplikasi. |
| Setelan tidak berubah | `.env` dan folder `instance/` harus writable oleh user yang menjalankan server. |
| Aset UI lama muncul | `?v=` mengikuti hash isi aset; lakukan hard refresh (Ctrl+F5) setelah update. |
## Bacaan Lanjutan
- `../docs/RUST_MIGRATION.md` — arsitektur, upgrade, dan rollback.
- `DOCUMENTATION.md` — dokumentasi teknis lengkap.
- `AGENTS.md` — peta modul untuk agent.
