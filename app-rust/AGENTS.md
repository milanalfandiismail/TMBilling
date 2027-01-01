Akses: gunakan tool native (file, terminal, git, jaringan). Lingkup: kerjakan persis diminta; tanpa refactor, opsi, file tambahan; tanpa perintah eksekusi: rencana saja. Bukti: cari bukti dulu; tanpa bukti katakan tidak ada, jangan menebak; bug: lapor, sertakan bukti. Eksekusi: file sementara %TEMP%; verifikasi satu panggilan dengan perubahan; proses panjang jalan sampai port siap/timeout, tetap hidup, bisa dibunuh beserta anak proses. Lingkungan: drive penuh/read-only: build %TEMP%\<proyek>_target; error 1455: -j 1.

Kritis: kode seminimal mungkin tanpa overengineering; komentar kode dihapus; file kode/test maksimal 200 baris (lebih = pecah).

Jawaban: maksimal 10 kata. Hasil dulu, alasan, langkah berikutnya. Tanpa sapaan, tanpa ulang pertanyaan. Kode, perintah, path, angka, error apa adanya. Pertahankan kata tidak, jangan, hanya. Peringatan keamanan, aksi tak bisa dibatalkan: kalimat penuh.

Rencana: satu baris per tugas: aksi, path, perintah. Tanpa alasan, verifikasi. Urut dependensi. Akhiri satu kalimat minta persetujuan.

# TMBilling: A Map for Agents & Dynamic Context Guide

Sistem Manajemen Billing Warnet & Game Center Modern (Enterprise-Grade).
Arsitektur **3-Layer Separation of Concerns (SoC)**: Backend Rust (axum + sqlx), Frontend Modular ES6 Vanilla JS, Client WarnetAgent Rust (GPUI) & Android TV (Compose), serta TightVNC Remote Control.

Master Dokumentasi Acuan Tunggal (*Single Source of Truth*): [DOCUMENTATION.md](file:///c:/Project%20GIT/TMBilling/app-rust/DOCUMENTATION.md).

> 📌 **Catatan Portabilitas**: Dokumen ini dirancang agar sepenuhnya **PORTABLE** untuk semua AI Coding Agent (Claude Code, Cursor, Copilot, ChatGPT, Windsurf, Antigravity, dsb) tanpa ketergantungan pada tool MCP tertentu.

---

## 🦀 Backend Rust 2.0.10 (rilis aktif)

- **Rilis aktif**: `app-rust/`, biner tunggal `tmbilling-server.exe`. Versi dari `app-rust/Cargo.toml` (saat ini `2.0.10`) adalah satu-satunya sumber versi backend.
- **Entry**: `app-rust/src/main.rs` — mode `--init`, `--apply-update <zip> <dir>`, dan mode normal (baca `.env`, kunci `instance/server.lock`, buka DB + `ensure_schema`, seed, scheduler + tray, bind `0.0.0.0:7015`).
- **Layer**: `routes/` (HTTP tipis) → `services/` (aturan bisnis) → `repositories/` (SQL) → `models/`. Middleware: `auth`, `csrf`, `whitelist`, `security`.
- **State**: `app-rust/src/state.rs` memegang pool sqlx, seluruh cache in-memory, antrean perintah, dan `write()`. Semua jalur tulis WAJIB lewat `state.write()` (satu lock global) karena SQLite.
- **Keamanan**: cookie `tm_session` (HMAC-SHA256, 24 jam, user dimuat ulang tiap request), CSRF double-submit `csrf_token`/`X-CSRFToken`, IP whitelist hanya untuk `/kasir/` + `/api/v1/kasir/`, `admin_only`, dan `shift_required` untuk endpoint uang/sesi. Guard CSRF juga dipasang pada rute portal member `/member/*`.
- **Uang & sesi**: `sisa_menit` guest = durasi beli − terpakai; member/admin = saldo/waktu tersimpan − terpakai. `sisa_detik` memakai basis yang sama dalam detik, termasuk fallback member tanpa `waktu_tersimpan_awal` ke `member_waktu_tersimpan`; status sesi aktif ditutup server saat `sisa_detik <= 0`. `sesi_detail` dashboard menyertakan `sisa_detik` selain `sisa_menit`/`sisa_waktu`. UNIQUE `uq_aktif_sesi_pc`/`uq_aktif_sesi_member` dipetakan ke `"PC sedang dipakai"`. Transaksi `tutup_sesi` ber-`no_nota` NULL tidak tampil di laporan billing.
- **Database**: SQLite WAL `instance/warnet.db`, 24 tabel dari `app-rust/migrations/0001_schema_head.sql`. Migrasi aditif + snapshot, stempel `HEAD_REVISION = "a2b3c4d5e6f7"`, tanpa drop. Waktu DB UTC; tampilan memakai zona setting (default `Asia/Makassar`).
- **Dokumen**: `../docs/RUST_MIGRATION.md` (arsitektur & upgrade), `README.md` (operasional), `DOCUMENTATION.md` (teknis lengkap).

---

## 🗺️ Peta Direktori & Kepemilikan Modul Lengkap (Exhaustive Map)

### 1. Berkas & Skrip Root Direktori

| Berkas/Folder | Tanggung Jawab & Cakupan |
|---|---|
| `app-rust/` | **Backend aktif**: `app-rust/src/`, `migrations/`, `packaging/`, `tests/`, `Cargo.toml`. |
| `app-rust/packaging/install.bat` | Salin `tmbilling-server.exe` ke folder induk + daftarkan autostart `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`. |
| `app-rust/packaging/update.bat` | Terapkan ZIP pembaruan lewat `tmbilling-server.exe --apply-update`. |
| `app-rust/migrations/0001_schema_head.sql` | Skema head 24 tabel + `0001_schema.json` (metadata parity test). |
| `app-rust/package.json` | DevDependencies frontend (`tailwindcss` + `@tailwindcss/cli` 4.3) dan skrip `dev:css`/`build:css`. |
| `app-rust/tailwind.config.js` | Konfigurasi Tailwind untuk dashboard kasir dan client kiosk UI. |
| `build_and_deploy.bat` | Kompilasi biner klien (Rust/C# multi-file: `HardwareHelper/*.cs`, `TMLHMService/*.cs`) dan build aset CSS. |
| `CHANGELOG.md` | Riwayat perubahan rilis (*Keep a Changelog*). |
| `README.md` | Ringkasan publik, sorotan fitur, dan quickstart server Rust. |
| `docs/superpowers/plans/`, `docs/superpowers/specs/` | Rencana/desain agent; di-ignore Git, bukan runtime. |
| `AGENTS.md` | Aturan inti global AI agent (root); sinkron dengan `CLAUDE.md`. |
| `CLAUDE.md` | Aturan inti agent Claude (root); sinkron dengan `AGENTS.md`. |
| `app-rust/AGENTS.md` | Peta modul dan aturan teknis backend (dokumen ini). |
| `DOCUMENTATION.md` | Dokumentasi teknis lengkap (arsitektur, 251 route, 24 tabel, 33 indeks, frontend, klien, operasional). |
| `README.md` | Build, menjalankan server, rilis, troubleshooting. |
| `LICENSE` | MIT License. |
| `app-rust/app/static/`, `app-rust/app/templates/` | Aset frontend crate `app-rust` yang di-embed ke biner Rust saat build. |

### 2. Backend Rust (`app-rust/`)

#### A. Entry, Konfigurasi, dan Bootstrap
- `app-rust/src/main.rs`: mode CLI, `Config::load` (`.env` + `SECRET_KEY` acak write-through), kunci instance, `AppState::new`, scheduler, tray, bind port.
- `app-rust/src/config.rs`: `Config` (root, DB path, port, zona waktu, versi dari `Cargo.toml`/env build).
- `app-rust/src/services/auth/bootstrap.rs`: seed admin awal, `initial_admin.txt` di root aplikasi bila belum ada admin.
- `app-rust/src/services/auth/login_throttle.rs`: throttle gagal login per (IP, username) + per IP; map dibatasi `MAX_TRACKED_KEYS=4096` (evict entri dengan timestamp terbaru paling lama setelah retain expired), snapshot persistensi dibuat dan ditulis di dalam lock (`fail`/`ok`) agar urutan tulis terjaga.
- `app-rust/src/db/mod.rs`: buka pool SQLite (WAL, foreign key, busy timeout). `app-rust/src/db/migrate.rs`: `ensure_schema` aditif + snapshot + stempel revisi. `app-rust/src/db/write_lock.rs`: gerbang tulis (`WRITE_LOCK_SLOW` bila antre lama).

#### B. Router (`app-rust/src/app.rs`)
- 251 registrasi `.route(` (7 `app.rs`, 173 `app_routes.rs`, 70 `app_routes_public.rs`, 1 `services/vnc/vnc_service.rs`); sumber kebenaran endpoint.
- Urutan guard: publik/client agent (tanpa guard) → `csrf` → `whitelist` → `admin_only`/`shift_required` pada domain sensitif.
- `/static/{*path}` disajikan dari aset ter-embed dengan `Cache-Control: immutable`; `assets::cache_version()` (hash isi) dipakai sebagai `?v=`.
- `/api/health` publik; halaman `/kasir/` dan `/kasir/login` dirender minijinja.

#### C. Route Domain (`app-rust/src/routes/` — 26 domain, 63 file)
| Domain | Tanggung Jawab |
|---|---|
| `auth/` | Login/logout kasir & admin, login member publik, cek sesi. `auth_kasir.rs` (login/logout/check/login_page) dan `auth_kasir_admin.rs` (admin_check). |
| `client/` | Handshake agent, heartbeat, polling sesi/perintah (role `launcher` tidak me-reset `is_admin_mode`), emergency & admin login, katalog game publik `GET /api/v1/public/game` & `/api/v1/public/game/all`, unduh paket update klien `GET /api/v1/public/client/update.exe` (dari `<root>/client-update/TMBilling.exe`). Upload screenshot (`/api/v1/public/monitor/screenshot/upload` & `/api/v1/public/client/screenshot/upload`) menerima body maks 10 MiB lewat `DefaultBodyLimit::max(BATAS_BYTE)` dengan konstanta `BATAS_BYTE` yang sama di `services/monitor/screenshot.rs`. |
| `pages.rs` | Halaman kasir, login, penerbitan ulang cookie CSRF. |
| `dashboard/` | Statistik dashboard, ringkasan PC (`pc_list` menghitung tz sekali per request), omzet hari ini. |
| `pc/`, `grup/`, `paket/` | CRUD meja, grup tarif, paket billing + arsip/restore. |
| `member/` | Member, top-up saldo, refund, riwayat, reset password. |
| `menu/` | POS FnB, stok, kategori, laporan menu, struk thermal. |
| `sesi/` | Buka/tambah/pindah/tutup sesi, blackout, refund. |
| `shift/` | Buka/tutup shift, blind cash reconciliation, riwayat. |
| `report/` | Laporan billing/keuangan, struk, ekspor PDF/Excel, cleanup. |
| `monitor/`, `hardware/` | Telemetri, proses, screenshot privat (trigger mencatat deadline 30.000 ms per PC; command screenshot kedaluwarsa dibuang saat polling; upload sukses membersihkan pending; status mengembalikan `screenshot_pending`/`screenshot_deadline_ms`), remote action, baseline hardware. List hardware mengambil meta PC sekali per request (bukan per baris); respons hardware menyertakan field `*_display` (`last_update_display`, `hardware_mismatch_time_display`, `hardware_last_sync_display`, `hardware_cctv_window_display`) sesuai timezone aktif; field raw dan `last_update_ts` tetap. |
| `vnc/` | Start/stop/status proxy + relay WebSocket RFB. |
| `settings/` | Pengaturan, API key, whitelist, backup/restore, impor database Python 1.6.5, migrasi & update, client-update (TMBilling.exe), QRIS. |
| `backup/`, `blackout/`, `notes/`, `maintenance/`, `game/`, `tournament/`, `user/`, `arsip/`, `public/`, `server_monitor/` (`lhm_stop` menghentikan `TMLHMService.exe` lewat `update::hentikan_lhm`: `--stop`, fallback `taskkill` + `sc stop WinRing0_1_2_0`), `mikrotik/` | Domain operasional lain; nama folder = fitur. |

#### D. Service (`app-rust/src/services/` — 26 domain, 67 file)
Aturan bisnis inti:
- `sesi/sesi_service.rs`: `buka_guest`, `buka_member`, `buka_admin`, `tambah_waktu(_batch)`, `tutup`, `tutup_locked`, `pindah_pc`, `cleanup_expired`, `refund_paket_guest`, `sync_waktu_member`. Semua tulis di dalam `state.write()`.
- `member/`: top-up batch atomik (`tambah_waktu` prefetch paket + tz di luar loop; `durasi_menit`, `harga`, `kadaluarsa_hari` dikali `qty`), `list`/`detail` batch grup + tz sekali per request, refund klaim atomik, sinkron hotspot MikroTik saat create/update/delete (`sync_member`).
- `mikrotik/`: login menolak `!trap`, fallback CHAP `=ret=`, `sync_members` menghitung berhasil/gagal.
- `report/`: `harian()` menjalankan lima query paralel `tokio::join!`. `billing()` hanya memuat transaksi bernomor nota (`no_nota IS NOT NULL`), kolom pelanggan/paket/PC dari join. `kantin()` menghitung `breakdown_metode` (`{"count", "total"}` per metode) dari seluruh nota yang lolos filter tanggal/kasir/metode/q sebelum pagination, sehingga identik di semua halaman; nilai kosong/`Cash` dinormalkan ke `Tunai`; frontend tidak memakai fallback dari `history_menu` halaman aktif.
- `backup/`: snapshot SQLite + `inspect_schema` menolak DB non-TMBilling; restore menjalankan migrasi. Flag provider cloud menerima `true`/`1` (case-insensitive). `create()` mengembalikan `HasilBackup {nama, unggah, gagal}`; backup manual berstatus `partial` bila unggah cloud gagal, `AutoStatus.cloud_error` menyimpan galat cloud (backoff otomatis tetap hanya untuk galat lokal). Provider kosong dicatat `BACKUP_CLOUD_SKIPPED`, panic tugas unggah `BACKUP_CLOUD_ERROR`. Unggahan cloud memakai `agent_unggah()` (connect 30 s, total 600 s); tes provider tetap `agent()` 30 s. Cache settings tanpa cache negatif: miss selalu cek DB lalu isi cache.
- `shift/`, `blackout/`, `menu/`, `owner/`, `public/`, `vnc/`, `dashboard/`, `settings/`, `notes/`, `maintenance/`, `hardware/`, `game/`, `grup/`, `paket/`, `pc/`, `user/`, `tournament/`, `arsip/`, `client/`, `monitor/`, `server_monitor/`, `transaksi.rs`: lihat nama file untuk cakupan. (Handler health ada di `app-rust/src/routes/public/health.rs`.)

#### E. Repository & Model
- `app-rust/src/repositories/` — 18 file, satu per agregat (`transaksi.rs` memuat join member/sesi/pc untuk laporan, `sesi.rs` query sesi aktif, dst). `hardware/monitor.rs` `insert_row` mengambil id dari `execute().last_insert_rowid()`. `tournament/baca.rs` menyediakan batch `stages_all`, `team_counts`, `matches_by_turnamen`.
- `app-rust/src/models/` — 14 file (13 model + `mod.rs`) + `to_json()`; 24 tabel: `user`, `shift_record`, `grup`, `pc`, `paket`, `member`, `sesi`, `transaksi`, `transaksi_menu`, `menu_item`, `game`, `game_kategori`, `hardware_monitor`, `pc_process`, `pc_uptime_log`, `maintenance_ticket`, `tournament*`, `system_tutorials` (tabel warisan skema; tidak ada CMS aktif), `settings`, `mikrotik_config`, `alembic_version` (kompatibilitas), dll.

#### F. Middleware, Cache, Utils
- `middleware/auth.rs`: ekstraktor `Kasir`, `admin_only`, `shift_required`, TTL sesi; `revoked_before` dipangkas scheduler tiap tick dan saat load state (`retain_recent_revocations`, cutoff `>= now - SESSION_TTL_SECONDS` dipertahankan agar sesi `exp == now` tetap ditolak).
- `middleware/csrf.rs`: double-submit, `ensure_cookie`, `cookie_header` (Max-Age 86400).
- `middleware/whitelist.rs`: subnet check + bypass token, hanya path kasir.
- `middleware/security.rs`: CSP per-request. Nonce disuntik ke respons HTML (`pasang_csp`); mode selalu `enforce` tanpa saklar, dan laporan selalu ke `/api/v1/csp-report` (konstanta di modul, tidak bisa diubah lewat `.env`).
- `cache/` (8 store): `online`, `pc_network`, `settings` (write-through), `telemetry`, `uptime`, `screenshot_request` (deadline pending screenshot 30.000 ms per PC), `command` (antrean FIFO; `pop` memprioritaskan command non-screenshot paling depan lalu fallback `screenshot` paling depan dan menghapus key bila kosong; screenshot tidak dideduplikasi, `lock`/`unlock` tetap dedup; saat penuh screenshot tertua digeser agar command lain tidak terbuang; `replace_screenshot` mengganti seluruh screenshot PC secara atomik lalu memangkas command tertua dari depan sampai ≤ batas; `uptime` dibersihkan saat hapus PC/flush; `online` touch tanpa retain map dan `online_ids` prune entry kedaluwarsa), `mismatch` (API key salah).
- `utils/`: `time` (UTC ↔ zona), `logger` (JSON rotasi), `http` (response/redirect), `validators`, `idempotency` (TTL in-memory, bounded `IDEMPOTENCY_MAX_KEYS`, cek key lama dulu, evict timestamp tertua tanpa clone/sort seluruh map, `shortcut:`), `instance` (lock), `constants`, `helpers`.
- Update paket (`routes/settings/migration_routes/{upload,github,package}.rs`): upload ZIP distream per-chunk ke `instance/temp_update.zip`, klaim idempotency `update_zip` memakai `IdempotencyGuard` RAII yang ditahan sampai proses update keluar (`mulai_pembaruan(st, guard)`) sebelum membaca field/unduh; upload dibatasi `MAKS_BYTE` 500 MB (`melebihi_batas`); `PaketSementara` menghapus file temp saat gagal/dibatalkan dan mempertahankannya setelah validasi sukses untuk `mulai_pembaruan`; validasi ZIP/path traversal/zip bomb/prefix rilis di `spawn_blocking` lewat `validasi_paket_async`; tidak menahan `Vec<u8>` penuh.
- `scheduler.rs` (tick 60 detik; `flush_uptime` snapshot delta di dalam write lock lalu `deduct` setelah flush sukses; route `uptime_flush` delegasi ke sana), `tray.rs`, `update/` (`update.rs`, `apply.rs`, `tukar.rs`, `tukar_identik.rs`, `lhm.rs`, `ekstrak.rs`): tukar berkas ZIP melewati berkas identik sebelum `remove_file`/`rename`; sebelum swap `lhm.rs` menghentikan `TMLHMService.exe` via staging `--stop` (named event + `computer.Close()`, dibatasi 3 dtk agar versi lama tidak menggantung), fallback `taskkill /F /IM TMLHMService.exe` + `sc stop WinRing0_1_2_0`, lalu menyalakan LHM kembali via PowerShell `Start-Process -Verb RunAs -WindowStyle Hidden` hanya bila LHM benar-benar berhenti; route `lhm_stop` dan installer memakai urutan stop/unload yang sama (installer menunggu `WinRing0_1_2_0` berstatus `STOPPED` maks 10 dtk); `templates.rs` (minijinja shim Jinja), `assets.rs` (rust-embed + `cache_version`).

### 3. Client WarnetAgent (`WarnetAgent/`)
Aplikasi klien berjalan di setiap PC member/kiosk:

| Direktori / Biner | Tanggung Jawab & Cakupan |
|---|---|
| `TMBilling/` | Klien utama aktif GPUI Rust: multi-biner (`TMBilling.exe` & `TMGameLauncher.exe`). Struktur modular facade + submodul ≤200 baris: `src/state.rs` + `src/state/*`, `src/app.rs` + `src/app/*`, `src/app_actions.rs` + `src/app_actions/*`, `src/polling.rs` + `src/polling/*` (`polling/runner.rs`: cache `local_net()` 60 detik, refresh hanya setelah TTL; spawn `update` hanya bila `update::sedang_berjalan()` false), `src/update.rs` + `src/update/*` (`SEDANG_JALAN` + `sedang_berjalan()`), `src/platform/*` (termasuk `window_manager/tray.rs`, screenshot desktop penuh monitor utama tanpa pemilihan aplikasi/window: `screenshot_wgc.rs`/`screenshot_wgc_frame.rs` WGC one-shot `CreateForMonitor` monitor utama timeout 8 dtk, lalu `screenshot_dxgi.rs` (budget 1,5 dtk), lalu `screenshot.rs` GDI `screenshots::Screen::all()` pilih layar utama `.capture()` → PNG; `screenshot_frame.rs`/`screenshot_texture.rs` validasi/konversi frame; `screenshot_log.rs` log `%LOCALAPPDATA%\TMBilling\screenshot.txt` fallback `%TEMP%\screenshot.txt`; `screenshot_queue.rs`: antrean serial FIFO screenshot maksimal 2 permintaan pending total (1 sedang diproses + 1 slot antre), enqueue non-blocking (`try_send`) dan log saat penuh agar polling sesi tidak tertahan; command non-screenshot diprioritaskan di `CommandQueue::pop`), `src/ui/launcher/{card,layout}.rs` + submodul, `src/ui/kiosk/{login,info}` + submodul, `src/ui/overlay/{card,modals,panels}` + submodul, entry `src/main.rs` + `src/main/{options,demo}.rs`, biner launcher `src/bin/launcher.rs` + `src/bin/launcher/app/*`. `src/poster_cache.rs`: cache poster RAM LRU maks 256 entri (get menyegarkan `last_used`, evict entri tertua). `vendor/gpui-pre-windows` = patch [patch.crates-io]. Kredensial darurat dari registry/`config.ini`, fail-closed bila kosong. |
| `MGCTM/` | Watchdog C++ pengawas `TMBilling.exe`. |
| `mtm/` | Auxiliary watchdog & resilience guard. |
| `TMBilling_Monitor/` | Telemetri Rust modular (`src/main.rs` + `src/monitor/*`, `src/telemetry/*`, `src/vnc/*`, `src/config_crypto/*`) + `HardwareHelper.exe` (`HardwareHelper.cs` + `HardwareHelper/*.cs`) (LibreHardwareMonitor): CPU/GPU load & temp, RAM, active window, NIC speed. |
| `TMBilling_Uninstaller/` | Uninstaller registry/service/konfigurasi. |
| `Deploy/` | Firewall, sync registry, installer/uninstaller, TightVNC port 5900; `install.bat` (facade + `install_steps/{bootstrap,config_prompt,config_update,finish}.bat`) membuat password admin darurat acak bila dikosongkan. |

- Timer sesi non-admin `TMBilling`/`TMGameLauncher` sepenuhnya server-driven: klien hanya menerapkan `sisa_detik` (fallback `sisa_waktu * 60`) dari polling, tanpa hitung mundur atau autolock lokal. Server tetap otoritas waktu dan menutup sesi saat `sisa_detik <= 0`; klien menangani status `kosong` dengan `end_session()` + pemulihan kiosk. Lock/AFK tidak memanggil `end_session()` atau mereset `remaining_secs`; `RemoteAction::Lock` hanya mengosongkan sesi UI lokal untuk restore kiosk, lalu status aktif berikutnya memulihkan sesi dari server. Logout manual overlay tetap memakai POST `/selesai`.

### 4. Frontend Dashboard Kasir (`app-rust/app/static/` & `app-rust/app/templates/`)
#### A. Modular ES6 JavaScript (`app-rust/app/static/js/kasir/`)
- `app.js`: Entry point, event delegation, routing 29 tab view.
- `core/api.js`: Klien REST terpusat, CSRF otomatis, reload sekali bila CSRF ditolak.
- `core/modal.js`: Modal; `Modal.confirm` mendukung `requireCheck` untuk hapus permanen.
- `core/arsip_list.js`: Skema kolom + renderer tabel/kartu bersama, filter grup, footer total, `onChanged(cb)`.
- `core/skeleton.js`, `core/toast.js`, `core/utils.js`: skeleton statis, toast, formatter Rupiah/waktu/escape (`formatSisaDetik`: `<= 0` → `Sesi Berakhir`, positif dibulatkan ke atas per menit; kartu/sync dashboard memakai `sisa_detik` dengan fallback `sisa_menit * 60`, ambang merah `<= 300` detik).
- `core/delegation.js`: pengganti handler inline. Template wajib memakai `data-on-<event>="Modul.fungsi"` + `data-on-<event>-args='[...]'`; flag `-stop/-prevent/-self/-el/-key` mengatur `preventDefault`, `this`, dan filter tombol. Args JSON, atau ekspresi terbatas `event`/`this`/`this.value`/`this.checked`. Dilarang `onclick=` inline (diblokir CSP).
- `components/modal-buka.js`, `modal-tambah.js`, `modal-confirm-tambah.js`: alur buka sesi, tambah waktu, konfirmasi bayar.
- `modules/dashboard/detail_modal/modal_core_screenshot.js`: status screenshot memakai baseline `mtime_ms` (fallback `mtime` detik); trigger mengembalikan `deadline_ms`/`remaining_ms` dan modal memakai `remaining_ms` (fallback `SCREENSHOT_TIMEOUT_MS` 30.000 ms) sebagai deadline hitung mundur `Menunggu N detik`, polling async tiap 1 detik, preload/decode gambar baru sebelum reset tombol; timeout menampilkan Toast batas waktu habis. Helper poll/preload diekstrak ke `modal_core_screenshot_utils.js` (IIFE `window.__TM_ModalScreenshotUtils`) dan dimuat sebelum `modal_core_screenshot.js`. Facade `modal_core.js` mengekspor `clearScreenshotTimers`, `updateScreenshotButton`, `setScreenshotPending`, `clearScreenshotPending`, dan `mulaiHitungMundur` bersama method modal inti agar helper `this.*` tersedia pada `DashboardDetailModal`.
- `modules/dashboard/`: Kartu, tampilan compact, modal detail, process monitor, selection, denah, sidebar.
- `modules/`: 28 modul fitur (74 file JS): `arsip`, `blackout`, `catatan`, `dashboard`, `game`, `grup`, `hardware_checker`, `laporan`, `laporan_maintenance`, `laporan_menu`, `log`, `maintenance`, `member`, `menu`, `mikrotik`, `monitor`, `owner`, `paket`, `pc`, `remote`, `screenshot`, `server_monitor`, `settings`, `shift`, `struk`, `tournament`, `uptime`, `user`.

#### B. Template Jinja2 HTML (`app-rust/app/templates/`)
- `templates/kasir/base.html`: shell + meta CSRF; `index.html`: kontainer 29 file tab (+ `server_monitor/server_statistic.html`); `login.html`.
- `templates/kasir/components/`: navbar, sidebar (admin/kasir), modal induk.
- `templates/kasir/tabs/`: 29 tampilan tab.
- `templates/public/`: 13 file HTML (4 komponen + 9 halaman: landing, live PC, member login/dashboard, game, paket, specs, TV).
- Semua footer memakai `{{ year }}` dari `dasar()` untuk tahun berjalan.

### 5. Subsystem Navigator: Where Things Live

| Domain Fitur | Frontend JS | Backend Rust | Model Terkait |
|---|---|---|---|
| Blackout Recovery | `modules/blackout.js` | `app-rust/src/routes/blackout/`, `app-rust/src/services/blackout/` | `Sesi`, `PCUptimeLog` |
| Process Monitor | `modules/dashboard/dashboard_process_monitor.js` | `app-rust/src/routes/monitor/monitor_routes.rs`, `app-rust/src/cache/telemetry.rs` | `PCProcess` |
| VNC Remote | `modules/remote.js`, `core/vnc_client.js` | `app-rust/src/routes/vnc/`, `app-rust/src/services/vnc/` | `PC`, `Settings` |
| POS Kantin | `modules/menu.js`, `modules/struk.js` | `app-rust/src/routes/menu/`, `app-rust/src/services/menu/` | `MenuItem`, `TransaksiMenu` |
| Hardware Baseline | `modules/hardware_checker.js` | `app-rust/src/routes/hardware/`, `app-rust/src/services/hardware/` | `HardwareMonitor` |
| Shift Kasir | `modules/shift.js` | `app-rust/src/routes/shift/`, `app-rust/src/services/shift/` | `ShiftRecord`, `Transaksi` |
| Health & Resource | `modules/settings/settings_scheduler.js` | `app-rust/src/routes/public/health.rs` | `Settings` |
| Denah Meja | `modules/dashboard/map_view.js` | `app-rust/src/routes/pc/`, `app-rust/src/services/pc/` | `PC`, `Grup` |
| MikroTik QoS | `modules/mikrotik/index.js` | `app-rust/src/routes/mikrotik/`, `app-rust/src/services/mikrotik/` | `MikroTikConfig`, `Member` |
| Turnamen | `modules/tournament.js` | `app-rust/src/routes/tournament/`, `app-rust/src/services/tournament/` | `Tournament`, `TournamentMatch` |
| Backup & Restore | `modules/settings/settings_general.js` | `app-rust/src/routes/backup/`, `app-rust/src/services/backup/` | `Settings` |
| Auto-Update | `modules/settings/migration.js` | `app-rust/src/routes/settings/migration_routes.rs`, `app-rust/src/update.rs` | — |
| Client Update | `modules/settings/settings_client_update.js` | `app-rust/src/routes/settings/client_update_routes.rs`, `client-update/TMBilling.exe` | `Settings` |
| Client Security | `modules/dashboard/dashboard_compact.js` | `app-rust/src/routes/auth/`, `app-rust/src/middleware/{auth,csrf,whitelist,security}.rs` | `PC`, `cache/mismatch` |
| Nota Generator | `modules/struk.js` | `app-rust/src/services/transaksi.rs`, `app-rust/src/services/menu/` | `Transaksi` |
| Katalog Game | `modules/game/` | `app-rust/src/routes/game/`, `app-rust/src/services/game/` | `Game`, `GameKategori` |
| Maintenance | `modules/maintenance/`, `laporan_maintenance/` | `app-rust/src/routes/maintenance/`, `app-rust/src/services/maintenance/` | `MaintenanceTicket` |
| Uptime Tracker | `modules/uptime.js` | `app-rust/src/routes/pc/`, `app-rust/src/cache/uptime.rs`, `app-rust/src/scheduler.rs` | `PCUptimeLog` |
| Owner Analytics | `modules/owner.js` | `app-rust/src/routes/report/`, `app-rust/src/services/owner/` | `Transaksi`, `Sesi` |
| Member & Saldo | `modules/member/` | `app-rust/src/routes/member/`, `app-rust/src/services/member/` | `Member` |
| Paket Billing | `modules/paket/` | `app-rust/src/routes/paket/`, `app-rust/src/services/paket/` | `Paket` |
| Staff & RBAC | `modules/user/` | `app-rust/src/routes/user/`, `app-rust/src/services/user/` | `User` |
| Screenshot | `modules/screenshot/` | `app-rust/src/routes/monitor/screenshot_routes.rs`, `app-rust/src/cache/telemetry.rs` | in-memory |
| Unit PC | `modules/pc.js`, `modules/pc/` | `app-rust/src/routes/pc/`, `app-rust/src/services/pc/` | `PC`, `Grup` |
| Stok FnB | `modules/menu/stock_log.js` | `app-rust/src/routes/menu/`, `app-rust/src/services/menu/` | `MenuItem` |
| Data Diarsipkan | `modules/arsip/`, `core/arsip_list.js` | `app-rust/src/routes/arsip/`, `app-rust/src/services/arsip/` | `Grup`, `PC`, `Paket`, `Member`, `User`, `Game`, `MenuItem` |
| Catatan Shift | `modules/catatan.js` | `app-rust/src/routes/notes/`, `app-rust/src/services/notes/` | disk store |
| Audit Log | `modules/log.js` | `app-rust/src/routes/user/`, `app-rust/src/utils/logger.rs` | file JSON |
| Struk | `modules/struk.js` | `app-rust/src/routes/report/`, `app-rust/src/services/transaksi.rs` | `Transaksi` |
| Server Monitor | `modules/server_monitor/` | `app-rust/src/routes/server_monitor/`, `app-rust/src/services/server_monitor/` | sensor host |
| Public Specs | `templates/public/specs/index.html` | `app-rust/src/routes/public/` | `PC`, `HardwareMonitor` |
| Laporan Billing | `modules/laporan/index.js` | `app-rust/src/routes/report/`, `app-rust/src/services/report/` | `Transaksi`, `Sesi`, `Member` |

### 6. Perintah Cepat Pengujian & Build (Fast Commands)

```bat
cd app-rust
cargo build --release
cargo test -j 2 -- --test-threads=2
cargo test --test sesi_test -- --nocapture
```

```bat
:: Artefak rilis: exe + app-rust/packaging/install.bat + update.bat
:: Frontend
npm run build:css
node --check app-rust/app/static/js/kasir/modules/dashboard/dashboard_compact.js
```

> **Aturan eksekusi lokal:** manfaatkan seluruh core CPU bila alatnya mendukung (`cargo -j 16`, `npm run test:unit`, `robocopy /MT:16`, `7z -mmt=16`, `--jobs 0`). Paralelkan hanya pekerjaan independen; tulis DB, migrasi, backup/restore, dan `git add/commit` tetap serial.
>
> **Profil build rilis:** seluruh crate aktif (`app-rust` dan `WarnetAgent`) memakai default `[profile.release]` Cargo (`opt-level = 3`, `lto = false`, `codegen-units = 16`, `strip = "none"`).

### 7. Peta Suite Test
- `app-rust/tests/contract/` (17): `auth`, `billing_edge`, `client_agent`, `db_migration`, `db_purge`, `device`, `http`, `master_data`, `member_shift_notes`, `mikrotik`, `money_flow`, `ops`, `public_cms`, `report`, `sesi`, `settings`, `stress_1000_pc`.
- `app-rust/tests/unit/` (14): `cache`, `config`, `hardware_list`, `hardware_monitor`, `idempotency`, `logger`, `member_listing`, `member_topup`, `pc_screenshot`, `report_summary`, `scheduler`, `scheduler_flush`, `schema_parity`, `tournament_query`.
- Test `client_agent_test::auth_status_tests::status_member_membawa_data_profil` memakai `kadaluarsa_pada` dinamis (`Utc::now() + 24 jam`), bukan tanggal hardcoded.
- Suite E2E browser Playwright 15 suite hanya berupa arsip 1.6.5 di `archive-1.6.5/tests/e2e/` (proyek aktif tidak memiliki `tests/e2e/`). Klien GPUI `WarnetAgent/TMBilling/tools/e2e/` (unittest + fixture): 41 tes: `FlashTest`/`flash_probe.py` (frame putih transien), `cpu_probe.py` (CPU klien di mesin target), `InputTest` (Tab/Shift+Tab, caret di depan placeholder), `SessionEndTest` (modal + input kiosk dibuang saat sesi berakhir), `HoldTest` (kartu hilang + layar hitam 500 ms sebelum modal fullscreen), `FitTest` (ukuran window = kartu/1920x1080), `ShapeTest`/`transition_probe.py` (kiosk<->overlay: tidak ada frame isi salah, hitam, atau putih; jendela disembunyikan selama reshape), dua tes `settled paint` (tidak ada baris putih tersisa setelah transisi).

---

## 🔄 Aturan Pemeliharaan Dinamis (Dynamic Maintenance Rule)

> [!IMPORTANT]
> **ATURAN WAJIB BAGI SETIAP AGENT AI**:
> 1. Setiap perubahan (folder, file, modul, endpoint, arsitektur, konfigurasi, atau perilaku): **WAJIB selalu memperbarui peta dan aturan pada `AGENTS.md` ini** dalam perubahan yang sama, agar selalu sinkron dengan *working tree*.
> 2. Peta ini adalah referensi langsung agar sesi baru agent memahami konteks proyek tanpa eksplorasi redundan.
> 3. Jaga deskripsi direktori dan tautan berkas tetap sinkron dengan *working tree* (contoh path: `app-rust/src/routes/sesi/`).

---

## 📜 Panduan Operasional & Praktik Terbaik Agent (Portable Best Practices)

### 1. Prinsip Utama
- Instruksi harus kontekstual terhadap repo aktif; jangan berasumsi arsitektur repo lain berlaku.
- Solusi minimalis, rapi, dan menjaga backward-compatibility.

### 2. Berpikir dalam Kode
- Untuk analisis/pencarian/transformasi besar: jalankan skrip pembantu dan cetak hanya kesimpulan, bukan ribuan baris mentah.
- Tangani error dengan `try/catch` atau `?`/`Result` yang kokoh.

### 3. Operasi Repositori & Berkas
- **Sebelum mengedit**: baca file terkait, telusuri pemanggil, pahami dependensi.
- **Saat mengedit**: ubah hanya komponen yang berkaitan; hindari refactoring massal tak diminta.
- **Setelah mengedit**: validasi sintaks dan jalankan test terkait.

### 4. Konteks Khusus TMBilling
- **Backend**: Rust 2.0.10 (axum 0.8, sqlx 0.8 SQLite WAL, tokio, minijinja, rust-embed).
- **Frontend**: Vanilla ES6 modular, tanpa bundler runtime.
- **Client**: GPUI Rust (Desktop PC) + Android TV (Rental PS) + Rust Win32 Watchdog (MGCTM/mtm).
- **Database**: SQLite (`app-rust/instance/warnet.db` produksi; DB terpisah per test).
- **Single Source of Version**: `app-rust/Cargo.toml` (`version` = 2.0.10).
- **Cache Transient**: data yang sering di-polling WAJIB lewat store di `app-rust/src/cache/`.
- **Tulis DB**: selalu `state.write()`; jangan query langsung dari handler.

### 5. Arsitektur & Standar Performa Frontend Kasir (Zero CPU Thrashing)
- **Zero Infinite Keyframe Loops**: dilarang `animate-ping`, `animate-pulse`, `fade-in`, `zoom-in`, dsb. Status darurat memakai badge solid kontras (`[ ⚠️ TERPUTUS ]`, `[ 🔑 KEY TIDAK COCOK ]`, `[ ⚠️ LAN 100M ]`).
- **Zero Compositing Blur**: dilarang `backdrop-blur-*` dan `hover:brightness-*` pada modal/kartu; gunakan `bg-black/90`–`bg-black/95`.
- **Strict Dirty-Checking**: bandingkan nilai sebelum menyentuh DOM (`textContent`, `className`, `innerHTML`, `style`).
- **Static Skeletons**: placeholder statis `bg-[#202020]`/`bg-neutral-800`, tanpa animasi.

### 6. Komunikasi
- Bahasa Indonesia, lugas, teknis, langsung pada pokok masalah.
- Paparkan alasan teknis di balik keputusan arsitektural/perbaikan bug.

---

Jangan pernah jalankan `cargo test` (lambat); user tes manual sendiri. Cukup verifikasi kompilasi (`cargo check`).
