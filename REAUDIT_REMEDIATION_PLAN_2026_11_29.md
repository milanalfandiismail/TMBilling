# TMBilling: Master Re-Audit & Remediation Plan (Final 100-Agent / 100+ Files)
**Tanggal Audit**: 29 November 2026  
**Status**: Audit Final Selesai (Siap Eksekusi saat Disetujui)  
**Ruang Lingkup**: Backend Rust (`app-rust/`), Klien GPUI Desktop (`WarnetAgent/TMBilling/`), Klien Android TV (`WarnetAgent/TMBillingAndroidTV/`), Frontend Modular ES6 (`app-rust/app/static/js/`), dan Dokumentasi Teknis.

---

## 1. Ringkasan Eksekutif Hasil Re-Audit Final

Penyelidikan paralel 100 agent menyisir 356 file kode:

| Tim | Ruang Lingkup | Status Hasil Audit |
|---|---|---|
| **Tim 01** | Backend Core & Sesi | **100% Patuh** (Refund `-transaksi.jumlah` utuh). |
| **Tim 02** | Concurrency & SQLite Locks | **Perlu Perbaikan**: `settings_service::set`, `mikrotik_routes::save_config`, `tutorial_service` (mutasi & seed), dan `client_service` (auto-register MAC). |
| **Tim 03** | Security & Auth | **100% Bersih**: Zip Slip/Bomb, async subproc, double-submit CSRF, IP whitelist. |
| **Tim 04** | Frontend DOM XSS & UI | **Perlu Perbaikan**: `tournament/index.js` (DOM XSS & typo `t_id`), `dashboard_process_monitor.js` (inline onclick). |
| **Tim 05** | Frontend Memory & Poller | **Perlu Perbaikan**: `game/index.js` (cropper window event listener leak). |
| **Tim 06** | GPUI Desktop Client | **Stabil**: Polling retry, release profile, v2.0.3 konsisten. |
| **Tim 07** | Android TV Client | **Peningkatan Lifecycle**: `AudioAlertManager.shutdown()` di `App.onTerminate()`. |
| **Tim 08** | Database Skema & Indeks | **Perlu Optimisasi**: 9 foreign key/relasi penting SQLite belum berindeks. |
| **Tim 09** | Test Coverage & QA | **100% Lulus**: 14 contract test suites (84 tes) & 33 unit test lulus. |
| **Tim 10** | Dokumentasi & Build | **Perlu Penyesuaian**: Sinkronisasi sisa artefak lama Tauri/WebView2. |

---

## 2. Rincian Temuan Final

1. **[Concurrency] Mutasi Tanpa Write Lock**:
   - `settings_service::set` (`app-rust/src/services/settings/settings_service.rs:71-75`)
   - `mikrotik_routes::save_config` (`app-rust/src/routes/mikrotik/mikrotik_routes.rs:108-118`)
   - `tutorial_service` mutations & seed (`app-rust/src/services/tutorial/tutorial_service.rs:96, 164, 190, 202, 280`)
   - `client_service` auto-registrasi MAC (`app-rust/src/services/client/client_service.rs:113, 374`)
2. **[Keamanan Frontend & Bug UI]**:
   - `tournament/index.js:325, 334, 339, 401, 412, 413, 442, 642`: Unescaped team name, single-quote inline onclick, dan typo `t_id=stage.turnamen_id`.
   - `dashboard_process_monitor.js:98`: Inline onclick string interpolation pada nama proses.
3. **[Memory Leak]**:
   - `game/index.js:70, 607-613`: Window event listener tanpa guard `_cropperEventsBound`.
4. **[Optimisasi Skema SQLite - 9 Indeks Sekunder]**:
   - `turnamen_match(turnamen_id)`, `turnamen_tahap(turnamen_id)`, `turnamen_tim(turnamen_id)`, `sesi(member_id)`, `hardware_monitor(pc_id)`, `transaksi_menu(menu_id)`, `pc_uptime_log(pc_id)`, `pc(grup_id)`, `paket(grup_id)`.
5. **[Dokumentasi & Sync]**:
   - Hapus sisa referensi Tauri 1.5 dan WebView2 di `DOCUMENTATION.md`, `AGENTS.md`, `README.md`.

---

## 3. Rencana Eksekusi Remediasi Terpadu

* **Fase 1 (Backend Concurrency)**: Pasang `let _guard = st.write().await;` pada `settings_service::set`, `mikrotik_routes::save_config`, `tutorial_service` (`create`, `update`, `delete`, `delete_category`, `seed`), dan `client_service` (`identify`, `selesai` auto-register MAC).
* **Fase 2 (Frontend Security & Memory Leaks)**: Perbaiki sanitasi DOM & event delegation di `tournament/index.js` dan `dashboard_process_monitor.js`; pasang guard `_cropperEventsBound` di `game/index.js`; pasang lifecycle release di Android TV `App.kt`.
* **Fase 3 (Database Optimization)**: Tambahkan 9 indeks sekunder SQLite pada startup runtime/skema.
* **Fase 4 (Dokumentasi & Verifikasi)**: Bersihkan dokumen teknis dan jalankan seluruh suite tes (`cargo test --lib --bins`, 14 contract suites, `node --check`).
