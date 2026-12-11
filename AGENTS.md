# TMBilling: Peta Repo (ringkas)

Sistem Manajemen Billing Warnet & Game Center. Backend aktif: biner Rust `app-rust/` (axum + sqlx + SQLite WAL). Frontend Modular ES6 ada di `app-rust/app/static/` dan `app-rust/app/templates/` (di-embed ke biner). Klien PC (GPUI, Rust) ada di `WarnetAgent/TMBilling/`; klien TV Rental PS (Kotlin + Jetpack Compose) ada di `WarnetAgent/TMBillingAndroidTV/`; klien Tauri 1.6.5 diarsipkan di `archive-1.6.5/WarnetAgent/TMBillingTauri/`; watchdog MGCTM/mtm tetap di `WarnetAgent/` (belum diintegrasikan ke klien GPUI). Server Python 1.6.5 dibekukan di `archive-1.6.5/` (referensi migrasi, bukan runtime). Packaging installer terpusat (Manual Batch & Inno Setup 6) ada di `installer/` (`build_manual_server.bat`, `build_manual_client.bat`, `TMBilling-Server.iss`, `TMBilling-Client.iss`, `assets/`).

Dokumen acuan lengkap (WAJIB dibaca sebelum menyentuh kode):

- `app-rust/AGENTS.md` — peta modul backend, endpoint, service, model, aturan uang/sesi, perintah cepat, standar test.
- `app-rust/DOCUMENTATION.md` — dokumentasi teknis lengkap (arsitektur, 248 route, 24 tabel, frontend, klien, operasional).
- `app-rust/README.md` — build, menjalankan server, rilis, troubleshooting.
- `docs/RUST_MIGRATION.md` — arsitektur, prosedur upgrade, dan rollback.


## 14. ATURAN EKSEKUSI — FASTSH WAJIB, SATU TOOL CALL BANYAK LANGKAH

1. SEMUA command lokal WAJIB lewat fastsh (run / run_batch / session) dengan `cwd` proyek yang benar. Dilarang memakai PowerShell/Bash native untuk command biasa (grep, node, cargo, git, curl, dsb).
2. Pekerjaan berurutan (baca file → edit → node --check → cargo build → git diff → curl) TIDAK dipecah jadi banyak tool call dan TIDAK dijalankan satu-satu dengan shell native. Tulis SATU driver script (.mjs/.ps1) via write tool, lalu jalankan lewat SATU fastsh run. Satu tujuan = satu tool call.
3. Di dalam driver boleh ada banyak operasi internal: fs.read/write/edit/copy/rename, grep, node --check, cargo build/test, curl API, git diff, hitung baris. Driver mengumpulkan status, mencetak ringkasan per langkah `[ok]`/`[gagal]`, dan exit non-zero bila ada yang gagal.
4. Operasi file WAJIB dibatch: `node C:/MCP/crud/crud.mjs` via fastsh dengan ops JSON (write/edit/read/copy/move/delete/mkdir/exists/list/append) — banyak file dan banyak op dalam SATU call (`--b64` untuk kecil, `--ops <file>` untuk besar). Jangan write/edit/read satu per satu.
5. Pencarian dan tugas independen: `fastsh run_batch` dengan `cwd` + `cmds` (atau `jobs` DAG bila ada ketergantungan) — bukan satu command per call.
6. Pengecualian dari fastsh hanya dua: (a) proses background yang harus tetap hidup setelah turn (server/dev server) → shell background; (b) fastsh error/parse error/tidak tersedia → laporkan, baru pakai shell native.
7. Driver wajib idempoten dan berpenjaga: sebelum edit, cek apakah teks target sudah ada/berubah (`includes(...)`), aman dijalankan ulang.
8. Verifikasi (node --check, build, test, diff stat, grep hasil) dilakukan DI DALAM driver/batch yang sama, bukan tool call berikutnya.
9. Hanya boleh berhenti memanggil tool baru jika output langkah sebelumnya dibutuhkan untuk keputusan/pertanyaan ke user, atau langkah berikutnya bergantung pada hasil yang belum pasti.
10. Path selalu absolut. Di argumen fastsh jangan pakai variabel shell `$`, backtick, atau pipe rumit — tulis script-nya dulu, lalu jalankan via fastsh.
11. Output akhir ke user cukup ringkasan bullet per langkah (path:line/status), bukan dump mentah seluruh output driver.
12. Target: task biasa selesai dalam ≤5 tool call terlihat. Jangan satu command per call.

13. Audit/scanning/perintah skala codebase memakai engine paralel `.claude-flow/ruflo-swarm-runner.mjs`, digabung dengan aturan di atas (satu call, banyak command).
