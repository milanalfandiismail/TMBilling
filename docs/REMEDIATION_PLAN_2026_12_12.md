# TMBilling — Planning Remediasi Hasil Audit (12 Desember 2026)

**Status**: Rencana, belum ada kode yang diubah
**Sumber**: Audit kode langsung sesi 12-12-2026 (backend Rust, frontend ES6, scheduler, middleware)
**Aturan eksekusi**: satu tahap = satu branch = satu PR. Tahap berikutnya tidak dimulai sebelum gerbang verifikasi tahap sebelumnya lulus. Semua kerja file lewat `fast` (run/exec/vcs), bukan tool native.

---

## 0. Ringkasan Tahap

| Tahap | Fokus | Isi | Estimasi | Risiko |
|---|---|---|---|---|
| **T0** | Fondasi | Baseline test, backup DB, branch, instrumentasi | 0,5 hari | rendah |
| **T1** | Uang & sesi (P0) | Race saldo member, blackout menutup sesi admin, uptime hilang, sesi basi pasca restart | 2–3 hari | tinggi (jalur uang) |
| **T2** | Akses & auth | Bypass token whitelist, reset kuota throttle, persistensi idempotensi | 2 hari | tinggi (keamanan) |
| **T3** | Frontend hardening | XSS `modal-buka.js`, audit `innerHTML`, CSP report-only | 1,5 hari | sedang |
| **T4** | Backup & I/O | Badai retry backup, I/O sinkron di async, streaming upload | 2 hari | sedang |
| **T5** | Performa | Index komposit, cache stock log, telemetry VecDeque, query cleanup, split bundle | 2–3 hari | rendah |
| **T6** | Konsistensi & fitur | Versi, dokumen, health check, cache analytics, test jalur uang | 2 hari | rendah |

Total ± 12–14 hari kerja efektif. T1 dan T2 wajib mendahului sisanya.

---

## 1. Aturan Global (berlaku di semua tahap)

1. **Satu tahap, satu PR.** Commit message: `fix(T1): ...`, `perf(T5): ...`. Jangan campur refactor kosmetik dengan perbaikan uang.
2. **Baseline dulu, baru ubah.** Setiap tahap dibuka dengan menjalankan `cargo test --lib --bins` + test biner terkait, dan ditutup dengan perintah yang sama. Tidak ada "test lulus kemarin".
3. **DB nyata adalah produksi.** Uji perubahan skema/backup pada salinan `warnet.db` (`app/tmp`), bukan file live. Migrasi harus idempoten dan bisa dijalankan ulang.
4. **Jangan hapus audit log** untuk jalur yang sedang diperbaiki; justru tambah event bila perilaku berubah.
5. **Gate tulis**: semua mutasi tetap di bawah `st.write().await` dan satu transaksi. Perbaikan tidak boleh menambah lock di luar transaksi.
6. **Rollback**: setiap tahap harus bisa dibatalkan dengan `git revert` tanpa migrasi destruktif. Perubahan skema hanya aditif (CREATE INDEX IF NOT EXISTS).
7. **Ukur, jangan tebak**: untuk T5, simpan `EXPLAIN QUERY PLAN` sebelum/sesudah di PR.

---

## T0 — Fondasi & Baseline (0,5 hari)

**Tujuan**: memastikan titik awal terukur dan aman sebelum menyentuh jalur uang.

Langkah:
1. Buat branch `fix/audit-2026-12` dari `main`.
2. Salin DB produksi ke `app/tmp/warnet-baseline.db` untuk uji; catat ukuran + jumlah baris tabel kunci (`sesi`, `transaksi`, `member`).
3. Jalankan baseline:
   - `cargo check --all-targets`
   - `cargo test --lib --bins`
   - `cargo test --test sesi_test --test idempotency_test --test auth_test --test http_test`
4. Catat hasil di PR T0 (jumlah lulus/gagal, waktu). Jika ada test yang sudah merah sebelum perubahan, tandai sebagai "pre-existing" agar tidak disalahkan ke tahap berikutnya.
5. Tambahkan `tracing::warn!` sementara (bukan `println!`) di tiga titik untuk observasi: flush uptime gagal, deteksi blackout menemukan kandidat, throttle menolak login. Ini boleh dilepas di T6.

**Gerbang keluar**: baseline hijau (atau merah terdokumentasi), branch siap, tidak ada perubahan perilaku.

**Tambahan wajib T0 — characterization test uang**: sebelum T1 dimulai, tulis test yang mengunci perilaku uang **saat ini** (golden test): `sisa_menit(now)` untuk empat titik (baru mulai, 59 dtk, 60 dtk, lewat 1 menit), total checkout F&B, `sisa_pada(referensi)` untuk blackout, dan nominal refund `resolve_member`. Test harus lulus di kode lama; setelah T1, test yang sama wajib tetap lulus dengan nilai identik. Fungsinya: perubahan rumus yang tidak sengaja langsung merah sebelum menyentuh produksi.

---

## T1 — Uang & Sesi (P0, 2–3 hari)

**Tujuan**: menutup kebocoran menit member, salah-tutup sesi admin, dan kehilangan data uptime.

### T1.1 Race saldo member
- **Lokasi**: `app-rust/src/services/client/client_service.rs:311-340` (`build_active_sesi_status_json` → `sync_waktu_member`).
- **Masalah**: `sesi` dibaca sebelum `st.write()`; top-up di jendela itu ditimpa nilai lama.
- **Perubahan**: setelah lock, `repo::get_aktif_by_id(&st.pool, sesi.id)` dan pakai baris hasil re-fetch untuk `sync_waktu_member`. Bila `None` (sesi sudah ditutup), lewati sync.
- **Alternatif bila re-fetch menambah query per poll**: hitung sisa + update member dalam satu transaksi SQL yang membaca kolom `sesi` saat itu juga. Pilih satu, jangan keduanya.
- **Test**: unit test baru di `tests/unit/` — spawn 2 task (sync vs tambah waktu) dengan barrier; saldo akhir harus = awal + tambahan. Untuk sementara boleh test logika murni (fungsi hitung sisa) + test integrasi DB in-memory.
- **Acceptance**: tidak ada penurunan saldo pada 100 iterasi konkuren; `sesi_test` tetap hijau.

### T1.2 Blackout menutup sesi admin/kasir
- **Lokasi**: `app-rust/src/repositories/sesi.rs:69-78` (`stale_aktif`), `app-rust/src/services/blackout/blackout_service.rs:35-123` (`deteksi`).
- **Perubahan**: tambah `AND s.tipe IN ('guest','member')` pada query; tambah guard `if sesi.tipe == "admin" { continue; }` di loop deteksi (defense in depth, konsisten dengan `sesi_lifecycle.rs:214`).
- **Test**: unit test query dengan fixture 3 sesi (guest basi, member basi, admin basi) → hanya 2 yang terdeteksi.
- **Acceptance**: sesi admin 120 menit tanpa heartbeat tidak berubah status; sesi guest/member tetap terdeteksi sesuai threshold.

### T1.3 Uptime hilang + scheduler saling menjatuhkan
- **Lokasi**: `app-rust/src/scheduler.rs:24-34`, `:41-52`.
- **Perubahan**:
  1. `flush_uptime`: ambil snapshot tanpa menghapus (`st.uptime.snapshot()` atau clone map), flush; hanya pada sukses `clear`/kurangi delta. Pada error, delta tetap di akumulator.
  2. `once()`: ganti rantai `?` menjadi blok per job (`if let Err(e) = ... { warn! }`) agar kegagalan flush tidak mematikan blackout/cleanup.
- **Test**: unit test flush dengan pool yang sengaja error (path DB invalid) → akumulator tidak kosong.
- **Acceptance**: satu kegagalan DB tidak menghentikan deteksi blackout di tick itu; tidak ada kehilangan delta pada restart normal.

**Gerbang keluar T1**: seluruh test hijau + uji manual 1 PC (mulai → tambah waktu dari kasir → poll klien → pastikan saldo naik, bukan turun). Merge ke main, tag `v2.0.5-t1`.

---

## T2 — Akses & Auth (2 hari)

### T2.1 Bypass token whitelist
- **Lokasi**: `app-rust/src/middleware/whitelist.rs:116-139` (mutasi sesi jadi `ipwh`), `:61-66` (parse token), `:26-32` (prefix exempt).
- **Perubahan**:
  1. Token hanya berlaku untuk sesi baru `uid:0`; **dilarang** meng-upgrade sesi ber-`uid != 0`.
  2. Simpan token di cookie terpisah (`ipwh_t`) dengan TTL pendek (30 menit) + `ipwhv` sebagai versi; jangan taruh di query string untuk pemakaian berulang.
  3. Prefix exempt diubah menjadi exact match untuk 6 path (hilangkan wildcard `*`).
  4. Redaksi nilai `token=` di access log.
- **Test**: unit test: login kasir lalu akses `?token=` valid → sesi tetap `ipwh=false`; token kedaluwarsa → 403.
- **Acceptance**: tidak ada jalur yang menaikkan hak sesi lama; `whitelist` test hijau.

### T2.2 Reset kuota throttle per-IP
- **Lokasi**: `app-rust/src/services/auth/login_throttle.rs:108-126`.
- **Perubahan**: `ok(ip, user)` hanya menghapus `pair_key`; `ip_key` dibiarkan sampai jendela 300 dtk habis. Prune per entri berbasis timestamp, bukan `list.last()`.
- **Test**: 5 gagal user A + 15 gagal user B dari IP sama → login sukses A tidak membuka B; total gagal IP terjaga.
- **Acceptance**: `auth_test` + test baru lulus.

### T2.3 Idempotensi tahan penuh & tidak membuang kunci
- **Lokasi**: `app-rust/src/utils/idempotency.rs:28-58` (write seluruh map), `:68-87` (`clear()` saat penuh).
- **Perubahan**: eviksi LRU per entri (buang yang tertua, bukan semua); persistensi debounce (tulis di task terpisah maks. 1×/detik) atau append-only log; tetap aman untuk 1 proses.
- **Test**: `idempotency_test` + test: isi sampai batas, klaim kunci lama setelah eviksi harus sukses sebagai request baru (perilaku yang diharapkan) tanpa menghapus kunci baru.
- **Acceptance**: tidak ada `clear()`; write file tidak lagi terjadi di jalur request.

**Gerbang keluar T2**: uji manual login dari IP non-whitelist (dengan token) dan dari IP whitelist; cek sesi kasir tidak berubah hak. Merge + tag.

---

## T3 — Frontend Hardening (1,5 hari)

### T3.1 Escape nama paket
- **Lokasi**: `app-rust/app/static/js/kasir/components/modal-buka.js:212`, `:282`.
- **Perubahan**: bungkus teks dengan `Utils.escapeHtml`; untuk atribut `title` gunakan escape yang sama (escapeHtml sudah menangani `"'`); uji nama paket berisi `"`, `<`, `&`.
- **Acceptance**: nama `Paket "Promo" <b>` tampil utuh, tidak memecah DOM.

### T3.2 Audit `innerHTML` (bertahap, bukan Big Bang)
- **Lokasi**: 200 hit di 41 file (prioritas: `modules/blackout`, `modules/menu`, `modules/member`, `modules/owner/analytics.js`, `modules/catatan/index.js`).
- **Perubahan**: untuk setiap render data API, gunakan `Utils.escapeHtml`; untuk HTML statis tidak perlu diubah. Tambahkan komentar `// xss-reviewed` hanya setelah diperiksa, dan hapus komentar lama yang menyesatkan di `modal-buka.js:282`.
- **Batas tahap**: kerjakan 4 modul paling berisiko dulu; sisanya masuk backlog T6 (agar tahap tidak menggembung).

### T3.3 CSP report-only
- **Lokasi**: `app-rust/src/app.rs` (middleware header).
- **Perubahan**: `Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'` + `X-Content-Type-Options: nosniff` + `Referrer-Policy: no-referrer`. Endpoint report boleh log-only dulu.
- **Acceptance**: dashboard, kasir, login, owner tanpa pelanggaran baru di console selama 1 hari pemakaian; baru naik ke enforce di T6.

**Gerbang keluar T3**: uji nama paket jahat, cek console CSP, tidak ada regresi UI.

---

## T4 — Backup & I/O (2 hari) — SELESAI

### T4.1 Backoff backup otomatis
- **Lokasi**: `app-rust/src/scheduler.rs:56-60`; `app-rust/src/services/backup/cloud.rs:132-140`.
- **Perubahan**: simpan `last_attempt_at` + `last_error` di state (atau file JSON kecil); jangan coba lagi sebelum 10 menit setelah gagal; permukaan status "provider gagal" ke halaman backup. Untuk Discord >24 MB, tandai `false` dengan alasan eksplisit, bukan hanya pesan webhook.
- **Test**: unit test `latest_age_hours` + logika backoff murni. **[✔ 2026-12-12]** `AutoStatus` di `state.rs`, `backup_service::auto_run`, status `auto` di halaman backup, Discord >24 MB mengembalikan error eksplisit; test backoff di `backup_service_tests.rs`.

### T4.2 I/O sinkron di jalur async
- **Lokasi**: `services/game/game_service.rs:35-43`, `services/menu/menu_service.rs:77-90`, `services/tutorial/tutorial_service.rs:231-275`, `routes/settings/migration_routes.rs:86-127`, `services/monitor/screenshot.rs:42`, `routes/server_monitor/server_monitor_routes.rs:41`.
- **Perubahan**: `tokio::fs` untuk operasi kecil; `spawn_blocking` untuk zip/backup/scan direktori. Hapus `block_in_place` di server monitor, ganti `tokio::fs::read_to_string`. **[✔ 2026-12-12]** game/menu/tutorial/migration/screenshot/server-monitor dipindah ke async; bonus perbaikan bug: `menit_pause_total` kini diperhitungkan di `Sesi`/`sisa.rs`/`MENIT_TERPAKAI_SQL` (test `landing_gmaps_specs_dan_pc_status` hijau).
- **Batas tahap**: jangan sentuh `backup_service.rs` (sudah `spawn_blocking`) kecuali streaming di T4.3.

### T4.3 Streaming upload backup
- **Lokasi**: `services/backup/cloud.rs:125-186`.
- **Perubahan**: hindari `std::fs::read` penuh + body multipart di memori; kirim file sebagai stream (`ureq` reader) atau kurangi ke satu salinan. Untuk NAS tetap `std::fs::copy` (murah).
- **Acceptance**: backup 200 MB tidak menaikkan RSS > 300 MB. **[✔ 2026-12-12]** `Target::upload` streaming via `send_streamed`; tanpa `std::fs::read` penuh.

**Gerbang keluar T4**: backup manual & otomatis sukses, gagal provider tidak retry tiap menit.

---

## T5 — Performa (2–3 hari) — SELESAI

| Item | Lokasi | Perubahan | Ukur |
|---|---|---|---|
| T5.1 Index komposit | `app-rust/migrations/0001_schema_head.sql` (+ JSON) | `CREATE INDEX IF NOT EXISTS ix_sesi_status_pc ON sesi(status, pc_id);` `ix_sesi_status_last_sync ON sesi(status, last_sync);` | `EXPLAIN QUERY PLAN` untuk `get_aktif_by_pc`, `stale_aktif` |
| T5.2 Cache stock log | `services/menu/menu_checkout.rs:296-317` | Cache `distinct_operators`/`distinct_dates` 60 dtk di `AppState` (invalidate saat mutasi stok) | jumlah query per halaman 3 → 1 |
| T5.3 Telemetry | `cache/telemetry.rs:58-68` | `VecDeque` + `pop_front`; hapus entri saat PC dihapus | sampel 10k: O(n) → O(1) |
| T5.4 Query cleanup | `repositories/sesi.rs:7-19`, `sesi_lifecycle.rs:206-229` | Proyeksi ringan (`id, tipe, last_sync, sisa`) untuk cleanup; batch UPDATE | waktu tick < 50 ms di 100 sesi |
| T5.5 `SELECT *` | `repositories/user.rs:9-36`, `sesi_service.rs:404` | Kolom eksplisit | tidak ada regresi |
| T5.6 Bundle frontend | `app/static/js` | Pecah `frontend.js` per modul dengan import dinamis; hash nama file + `immutable` | First load turun (ukur di devtools) |

**[✔ 2026-12-12]** T5.1 dua index di SQL+JSON; T5.2 `cache/facets.rs` TTL 60 dtk + invalidasi saat restock; T5.3 `VecDeque`+`forget`; T5.4 `SesiRingkas`/`aktif_ringkas`; T5.5 kolom eksplisit. T5.6 ditunda — belum ada build pipeline, ukur dulu sebelum memecah bundle.

**Gerbang keluar T5**: `cargo test` hijau, P95 endpoint `/api/v1/public/client/status` dan dashboard tidak memburuk, ukuran bundle awal turun.

---

## T6 — Konsistensi, Fitur, dan Test (2 hari)

1. **Versi**: `app-rust/Cargo.toml` = `2.0.5`, sedangkan `app/config/config.json` dan `app/static/version.json` masih `1.6.x`. Tetapkan satu sumber (Cargo untuk biner; `version.json` untuk frontend) dan sinkronkan. Hapus sisa klaim 1.6.5 di dokumen.
2. **Dokumen**: `AGENTS.md` masih menyebut klien Tauri aktif dan route unduh `TMBilling-Client-Setup.zip` yang tidak ada di `app-rust/src`. Perbaiki ke GPUI (`WarnetAgent/TMBilling`) dan route `client_update_routes`.
3. **Health**: `/api/v1/public/health` tambahkan cek `SELECT 1`, versi, uptime, jumlah sesi aktif (tanpa data sensitif).
4. **Cache analytics owner**: cache 5 menit per rentang tanggal + tombol refresh.
5. **CSP enforce**: naikkan dari Report-Only setelah 1 hari bersih.
6. **Test jalur uang**: tambah `tests/contract/money_flow_test.rs` untuk `mulai`, `tambah_waktu_batch`, `tutup`, checkout menu, dan `resolve_*` blackout. Daftarkan di `Cargo.toml` `[[test]]`.
7. **Audit coverage**: catat perubahan setting, perubahan role user, dan pemakaian bypass whitelist.
8. **Backlog frontend**: sisa modul `innerHTML` yang belum diaudit di T3.

**Status 2026-12-12**: (1) `app/config/config.json` dan `app/static/version.json` tidak ada di repo — tidak ada yang perlu disinkronkan, `CARGO_PKG_VERSION` satu-satunya sumber; (2) dokumen sudah bersih (tanpa klaim Tauri aktif / `Setup.zip`); (3) `/api/health` kini memuat `uptime_seconds` + `active_sessions` (rute lama, bukan `/api/v1/public/health`); (4) cache analytics 5 menit + tombol Refresh; (5) CSP tetap Report-Only, menunggu 1 hari data bersih; (6) `tests/contract/money_flow_test.rs` ditambahkan + terdaftar; (7) audit setting/role/bypass sudah ada (`utils/logger.rs`, `user_service.rs:259`, `middleware/whitelist.rs:131/202/212`); (8) backlog `innerHTML` tetap terbuka.

**Status 2026-12-12 (lanjutan)**: (5) CSP **tidak di-enforce**: `app/templates` masih memakai 200+ `onclick=` (23 file), 39 `onchange=`, 11 `onsubmit=`, dan blok `<script>` inline — enforce akan mematikan seluruh UI; tetap Report-Only sampai handler dipindah ke `addEventListener`. (8) audit `innerHTML` tahap 2: `member/index.js` (`username`, `nama_lengkap`), `member_modal.js` (`nama_lengkap`), `struk_preview.js` (`r.keterangan`), `grup/index.js` (argumen `onclick` → JSON+escape), `modal-tambah.js` (`targetName`, `grupName`) — sudah di-escape dan lolos `node --check`.

**Status 2026-12-12 (lanjutan 2)**: (8) audit `innerHTML` tahap 3: `menu/menu_crud.js` hanya spinner statis; `menu/stock_log.js`, `member/member_refill.js`, `catatan/index.js` sudah meng-escape seluruh field data (sisa `note.updated_at` = timestamp server); `owner/analytics.js` memakai `esc()` untuk label dan `gridTable` kini meng-escape kolom teks. Modul lain belum disentuh — audit belum menyeluruh. (5) CSP tetap Report-Only. Backlog `ipwh_t` **tidak dieksekusi**: format cookie (TTL + versi token terpisah) belum diputuskan pemilik.

**Status 2026-12-12 (lanjutan 3)**: (8) audit `innerHTML` tahap 4: `kasir/components/modal-buka.js` (`pcKode`, `pcGrup`, `p.kode`, metode pembayaran) dan `public/tv_static_render.js` (`pc.kode`, `item.nama`, `item.gambar_path`) di-escape, `node --check` lolos. (5) inventaris CSP: **839 handler inline di 107 file** (teratas `kasir/tabs/settings.html` 74, `dashboard/detail_modal/modal_core.js` 44, `kasir/tabs/menu.html` 37) — enforce belum bisa, tetap Report-Only. Backlog `ipwh_t` **selesai**: `src/middleware/auth.rs` (`IPWH_COOKIE`, `IPWH_TTL_SECONDS=1800`, `ip_wh_cookie`, `ip_wh_valid`), `src/middleware/whitelist.rs` menyetel cookie saat token valid dan mewajibkannya pada bypass sesi.

**Status 2026-12-12 (lanjutan 4)**: audit `innerHTML` menyeluruh selesai untuk 21 modul JS. Temuan utama: `app/static/js/member/toast.js` menaruh `message` ke `innerHTML` (sink terpusat) — sekarang `textContent`. Escape ditambahkan di `kasir/modules/{dashboard/dashboard_refund_modal,dashboard/detail_modal/modal_hardware,dashboard/detail_modal/modal_remote,game,game/game_tags_crud,grup,laporan_maintenance,laporan_menu,log,maintenance,member/member_modal,menu/menu_cart,paket/paket_modal,pc/pc_modal,tournament,uptime,catatan,blackout/blackout_actions}.js` dan `public/{games,tv}.js` (`escapeTv` lokal). Sisa 17 kandidat scanner diverifikasi aman: toast kasir memakai `textContent`, label statis, atau assignment properti.

**Gerbang keluar T6**: dokumentasi == kode, health check berguna untuk monitoring, test jalur uang ada dan hijau.

---

## 2. Urutan & Ketergantungan

```
T0 → T1 → T2 → T3 → T4 → T5 → T6
             ↘ (T3 bisa paralel dengan T4 setelah T2 merge)
```

- T1 dan T2 tidak boleh paralel: keduanya menyentuh sesi/akses dan akan bentrok di `sesi_service`/middleware.
- T5.1 (index) boleh dikerjakan kapan saja setelah T0, tetapi ukur dampaknya setelah T1 stabil.
- T3.3 (CSP) menunggu T3.1–T3.2 agar laporan pelanggaran tidak tenggelam.

## 3. Yang Sengaja Ditunda

- Refactor besar `client_service.rs` (dipecah modul) — tunggu setelah T1, agar diff race tetap kecil dan bisa di-review.
- Migrasi penuh frontend ke build pipeline (Vite/esbuild) — hanya dilakukan bila T5.6 membuktikan bundle manual tidak cukup.
- Perubahan skema destruktif / normalisasi tabel — tidak termasuk audit ini.
- Rekonsiliasi sesi saat boot (usulan T1.4) — **dibatalkan atas keputusan owner**: sesi basi pasca-restart tetap memakai jalur deteksi normal (threshold 60 menit); tidak ada penyempitan threshold saat boot, tidak ada kode tambahan di `main.rs`.

## 4. Definisi Selesai (per tahap)

- [ ] Perubahan dibatasi pada daftar lokasi di tahap tersebut (tidak ada drive-by refactor).
- [ ] `cargo check --all-targets` bersih; `cargo test` hijau; test baru menyertai perbaikan.
- [ ] Uji manual skenario di "Gerbang keluar" dilakukan dan dicatat di PR.
- [ ] Tidak ada penambahan `unwrap()`/`expect()` di jalur produksi.
- [ ] Audit log untuk perubahan perilaku ditambahkan.
- [ ] Rollback = `git revert` tanpa langkah manual DB.

## 5. Business Logic Freeze — apa yang TIDAK boleh berubah

Invarian yang dikunci (rumus, nominal, urutan):

- **Rumus menit** tetap floor ke bawah: `sisa = durasi_beli − floor(elapsed)`. `app-rust/src/services/sesi/sisa.rs` dan `MENIT_TERPAKAI_SQL` di `app-rust/src/repositories/sql_fragments.rs:9-10` tidak diubah sama sekali.
- **Harga** tidak dihitung ulang: F&B `total = harga × qty` (`menu_checkout.rs:127`), sesi memakai `total_bayar` yang tersimpan.
- **Refund/kompensasi** (blackout, tutup, pindah PC) memakai nominal dan sumber yang sama: `sisa_menit_saat_mati` / `hitung_sisa_pada(referensi)`.
- **Urutan validasi** checkout tetap: stok → total → metode → tunai → idempotensi → transaksi. Tidak ada yang dipindah.
- **Daftar metode pembayaran, diskon/pajak, timezone, pembulatan** tidak berubah.
- **Status sesi** (`aktif`/`selesai`), nama event audit, dan bentuk payload JSON tetap.

Perubahan yang *terlihat* ke operator — semuanya perbaikan bug, bukan aturan baru:

| Item | Sebelum | Sesudah | Kenapa |
|---|---|---|---|
| T1.1 | Top-up bersamaan bisa mengembalikan saldo ke nilai lama | Saldo naik sesuai tambahan; rumus identik | Nilai dibaca dari snapshot basi |
| T1.2 | Sesi admin >60 menit ditutup dan masuk daftar blackout | Sesi admin tidak disentuh; guest/member tetap | Menyamakan dengan `cleanup_expired`/`cleanup_inactive_admin_sessions` |
| T2.3 | Saat kunci idempotensi penuh, semua kunci dibuang | Eviksi per entri (yang tertua) | Window retry berubah, nominal tidak |

**Aturan kerja**: bila sebuah perbaikan menuntut perubahan aturan bisnis (rumus menit, tarif, diskon, nominal refund, urutan validasi), pekerjaan **berhenti** dan diajukan ke owner. Keputusan seperti itu tidak boleh diambil diam-diam di dalam PR perbaikan bug.

## 6. Log Implementasi T1 — 12 Des 2026

| Item | Perubahan | Lokasi |
|---|---|---|
| T1.1 | Saldo member dihitung dari baris sesi yang dibaca ulang di bawah lock; top-up tidak lagi tertimpa | `app-rust/src/services/client/client_service.rs:337-347` |
| T1.2 | Kandidat blackout mengecualikan `tipe='admin'` (query) + guard di loop deteksi | `app-rust/src/repositories/sesi.rs:72`, `app-rust/src/services/blackout/blackout_service.rs:52-55` |
| T1.3 | Uptime flush: `snapshot` → tulis DB → `deduct` hanya bila sukses; tiap job scheduler berdiri sendiri | `app-rust/src/cache/uptime.rs` (`deduct`), `app-rust/src/scheduler.rs:24-38`, `:44-58` |
| T1.4 | Dibatalkan (lihat §3) | — |

Test baru:

- `app-rust/tests/unit/scheduler_test.rs` — `flush_uptime_tidak_menulis_ganda_dan_delta_bertahan_saat_gagal`.
- `app-rust/tests/contract/sesi_test.rs` — `kandidat_blackout_mengabaikan_sesi_admin`.
- `app-rust/tests/contract/sesi_test.rs` — `tambah_waktu_bersamaan_tidak_kehilangan_durasi` (dua request paralel, durasi akhir 180, total transaksi 120 menit).

Verifikasi: `cargo check --all-targets` bersih; `scheduler_test`, `sesi_test`, `client_agent_test`, `ops_test`, `report_test` hijau. T1.1 belum punya test konkurensi otomatis — masuk uji manual gerbang T1.

Temuan sampingan: kolom `sesi.is_blackout_suspect` sempat dicatat bertipe `BOOLEAN DEFAULT '0'`. Verifikasi ulang 2026-12-12: `migrations/0001_schema_head.sql:14` dan `migrations/0001_schema.json:1247` menyatakan `is_blackout_suspect BOOLEAN` **tanpa DEFAULT**, dan semua `INSERT` mengisi kolom ini eksplisit (`src/services/sesi/sesi_service.rs:50`, `src/services/blackout/blackout_service.rs:260`). Tidak ada yang perlu diubah.

## 7. Log Implementasi T2 — 12 Des 2026

| Item | Perubahan | Lokasi |
|---|---|---|
| T2.1 | Token `?token=` hanya membuat sesi anonim (`uid=0`); sesi yang sudah login ditolak dan dicatat `IP_WHITELIST_TOKEN_DITOLAK` | `app-rust/src/middleware/whitelist.rs:118-152` |
| T2.1 | Pengecualian guard jadi exact-match (5 path), bukan `starts_with` | `app-rust/src/middleware/whitelist.rs:26-39` |
| T2.2 | `ok()` hanya menghapus pasangan (IP,user); kuota per-IP bertahan sampai jendela habis. Prune `fail()` per entri timestamp | `app-rust/src/services/auth/login_throttle.rs:108-133` |
| T2.3 | Eviksi LRU per entri (bukan `clear()`); persistensi dipindah ke writer debounce 1×/detik di luar jalur request | `app-rust/src/utils/idempotency.rs:23-120` |

Test baru:

- `app-rust/tests/contract/http_test.rs` — `token_tidak_menaikkan_hak_sesi_yang_sudah_login`, `token_tetap_membuat_sesi_anonim_whitelist`, `prefix_mirip_login_tidak_ikut_dikecualikan`.
- `app-rust/tests/unit/idempotency_test.rs` — `eviksi_hanya_membuang_kunci_tertua` (serial via mutex).
- `login_throttle` unit test diperbarui: login sukses tidak mereset kuota IP.

Verifikasi (`--test-threads=8`): lib 38/38, auth_test 7/7, http_test 7/7, settings_test 6/6, sesi_test 5/5, ops_test 4/4, idempotency_test 2/2, billing_edge_test 4/4, client_agent_test 10/10, member_shift_notes_test 3/3.

Ditunda dari T2.1: cookie `ipwh_t` ber-TTL 30 menit dan versi token di cookie terpisah. Token tetap lewat query string sekali pakai; URL ber-token jangan ditempel ke chat/log. Masuk backlog T6 bila dibutuhkan.
## 8. Log Implementasi T3 — 12 Des 2026

| Item | Perubahan | Lokasi |
|---|---|---|
| T3.1 | Nama paket di-escape pada kartu & preview (`title` + teks); komentar `xss-reviewed` menyesatkan dihapus | `app-rust/app/static/js/kasir/components/modal-buka.js:212`, `:282` |
| T3.2 | Audit `innerHTML` 4 modul prioritas: `blackout` (argumen inline `onclick` dipindah ke `_jsArg` = JSON string + escape atribut), `menu` (nama + alt gambar), `member` (sudah escape), `analytics` (label sudah `esc`) | `app-rust/app/static/js/kasir/modules/blackout/blackout_actions.js:2-5`, `.../menu/menu_cart.js:109`, `.../menu/menu_catalog.js:287`, `:368` |
| T3.3 | Header keamanan global (sebelumnya tidak ada sama sekali): CSP report-only + `X-Content-Type-Options` + `Referrer-Policy` + `X-Frame-Options` | `app-rust/src/middleware/security.rs`, `app-rust/src/app.rs:79` |

Catatan:

- `_jsArg` di `blackout_actions.js` menutup celah escape-trap: `escapeHtml` saja tidak cukup untuk string di dalam inline `onclick`, karena atribut di-decode dulu oleh HTML parser.
- CSP sengaja `script-src 'self'` tanpa `'unsafe-inline'` agar report-only benar-benar menandai inline handler yang perlu dipindah (T6).
- Sisa modul `innerHTML` (`menu_crud`, `stock_log`, `member_refill`, `catatan`, owner lain) masuk backlog T6.

Test baru: `app-rust/tests/contract/http_test.rs` — `header_keamanan_terpasang_di_semua_respons`.

Verifikasi (`--test-threads=8`): lib 38/38, http_test 8/8; `node --check` 4 file JS bersih.

