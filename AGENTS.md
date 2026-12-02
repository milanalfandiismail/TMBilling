# TMBilling: Peta Repo (ringkas)

Sistem Manajemen Billing Warnet & Game Center. Backend aktif: biner Rust `app-rust/` (axum + sqlx + SQLite WAL). Frontend Modular ES6 ada di `app-rust/app/static/` dan `app-rust/app/templates/` (di-embed ke biner). Klien PC (GPUI, Rust) ada di `WarnetAgent/TMBilling/`; klien TV Rental PS (Kotlin + Jetpack Compose) ada di `WarnetAgent/TMBillingAndroidTV/`; klien Tauri 1.6.5 diarsipkan di `archive-1.6.5/WarnetAgent/TMBillingTauri/`; watchdog MGCTM/mtm tetap di `WarnetAgent/` (belum diintegrasikan ke klien GPUI). Server Python 1.6.5 dibekukan di `archive-1.6.5/` (referensi migrasi, bukan runtime). Packaging installer terpusat (Manual Batch & Inno Setup 6) ada di `installer/` (`build_manual_server.bat`, `build_manual_client.bat`, `TMBilling-Server.iss`, `TMBilling-Client.iss`, `assets/`).

Dokumen acuan lengkap (WAJIB dibaca sebelum menyentuh kode):

- `app-rust/AGENTS.md` — peta modul backend, endpoint, service, model, aturan uang/sesi, perintah cepat, standar test.
- `app-rust/DOCUMENTATION.md` — dokumentasi teknis lengkap (arsitektur, 248 route, 24 tabel, frontend, klien, operasional).
- `app-rust/README.md` — build, menjalankan server, rilis, troubleshooting.
- `docs/RUST_MIGRATION.md` — arsitektur, prosedur upgrade, dan rollback.

## Aturan Eksekusi Multi-Agent & Audit (Wajib)
- Saat user meminta audit, scanning, testing, build, atau eksekusi perintah skala codebase/banyak file (misal kata kunci: "audit", "cek semua", "paralel", "100 agent", "jalankan command", "test"), JANGAN membaca atau menjalankan command satu per satu secara sekuensial di chat UI tool loop.
- Gunakan engine paralel RuFlo Swarm di `.claude-flow/ruflo-swarm-runner.mjs`. Seluruh 100 virtual agent memiliki kapabilitas otonom penuh (`fs:read`, `fs:write`, `fs:edit`, `exec:command`, `exec:terminal`, `test:run`) untuk membaca file, menulis patch/file, dan mengeksekusi shell/terminal command secara paralel multi-shard non-blocking, lalu sajikan ringkasan hasilnya.
