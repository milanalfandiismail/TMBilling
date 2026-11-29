# TMBilling: Peta Repo (ringkas)

Sistem Manajemen Billing Warnet & Game Center. Backend aktif: biner Rust `app-rust/` (axum + sqlx + SQLite WAL). Frontend Modular ES6 ada di `app-rust/app/static/` dan `app-rust/app/templates/` (di-embed ke biner). Klien PC (GPUI, Rust) ada di `WarnetAgent/TMBilling/`; klien TV Rental PS (Kotlin + Jetpack Compose) ada di `WarnetAgent/TMBillingAndroidTV/`; klien Tauri 1.6.5 diarsipkan di `archive-1.6.5/WarnetAgent/TMBillingTauri/`; watchdog MGCTM/mtm tetap di `WarnetAgent/` (belum diintegrasikan ke klien GPUI). Server Python 1.6.5 dibekukan di `archive-1.6.5/` (referensi migrasi, bukan runtime).

Dokumen acuan lengkap (WAJIB dibaca sebelum menyentuh kode):

- `app-rust/AGENTS.md` — peta modul backend, endpoint, service, model, aturan uang/sesi, perintah cepat, standar test.
- `app-rust/DOCUMENTATION.md` — dokumentasi teknis lengkap (arsitektur, 248 route, 24 tabel, frontend, klien, operasional).
- `app-rust/README.md` — build, menjalankan server, rilis, troubleshooting.
- `docs/RUST_MIGRATION.md` — arsitektur, prosedur upgrade, dan rollback.

## Aturan Eksekusi Multi-Agent & Audit (Wajib)
- Saat user meminta audit, scanning, atau analisis skala codebase/banyak file (misal dengan kata "audit", "cek semua", "paralel", atau "100 agent"), JANGAN membaca file satu per satu secara sekuensial di chat UI tool loop.
- Gunakan engine paralel RuFlo Swarm di `.claude-flow/ruflo-swarm-runner.mjs` yang membagi kerjaan serentak ke 100 virtual agent secara non-blocking (paralel multi-shard), lalu sajikan ringkasan temuan intinya.
