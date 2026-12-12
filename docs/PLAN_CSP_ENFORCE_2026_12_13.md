# Plan: CSP Enforce untuk app-rust

Tanggal: 2026-12-13
Status: perencanaan, belum ada kode yang diubah
Menggantikan: `docs/REMEDIATION_PLAN_2026_12_12.md` (selesai, dihapus)

## Tujuan

Memindahkan `Content-Security-Policy` dari Report-Only ke enforcing, tanpa mematikan UI, tanpa regresi fungsional, dan dengan jalur rollback satu flag.

Di luar cakupan: `style-src` (tetap `'unsafe-inline'` karena Tailwind/inline style), migrasi `innerHTML` ke rendering aman, Trusted Types.

## Baseline terukur (2026-12-13)

- Header saat ini: `app-rust/src/middleware/security.rs:10`
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'...`
  dikirim sebagai `content-security-policy-report-only` (`security.rs:13`).
- Handler atribut `on*` (regex `on[a-z]+="..."` dan `'...'`): **854 di 106 file**, 132 di antaranya ekspresi kompleks.
  - Template: 478 di 46 file (teratas `kasir/tabs/settings.html` 74, `kasir/tabs/menu.html` 37, `kasir/tabs/game.html` 30, `kasir/components/sidebar_admin.html` 25, `kasir/tabs/remote_server.html` 23, `public/member/dashboard.html` 18).
  - JS: 376 di 60 file (teratas `kasir/modules/dashboard/detail_modal/modal_core.js` 44, `pc/pc_modal.js` 16, `menu/menu_catalog.js` 15, `shift/shift_core.js` 14).
- Blok `<script>` inline tanpa `src`: **8 blok di 7 file** (salah satunya `app/templates/kasir/base.html:354`).
- Template dirender minijinja 2 (`Cargo.toml:77`) dan di-embed ke biner; setiap perubahan HTML = rebuild.
- Yang sudah benar dan tidak diubah: tidak ada `'unsafe-inline'` di `script-src`, tidak ada `unsafe-eval`.

## Prinsip keamanan

1. Enforce hanya diaktifkan setelah violation log bersih — bukan sebelum.
2. Mode dikendalikan env `CSP_MODE` (`report` default, `enforce` opt-in). Rollback = kembalikan env, tanpa revert kode.
3. Setiap batch codemod direview diff-nya per file; commit terpisah supaya bisa di-revert per batch.
4. Tidak ada `eval`/`new Function` dalam runtime pengganti handler.
5. Report endpoint hanya menerima POST JSON, dibatasi ukuran, tidak menyimpan body penuh.

## Fase

### P0 — Instrumentasi (tanpa mengubah perilaku UI)

- Tambah endpoint `POST /api/v1/csp-report`: validasi `Content-Type: application/csp-report`, batas body 8 KB, tulis ringkas ke log (`blocked-uri`, `violated-directive`, `document-uri`, `line-number`), rate-limit per IP.
- Tambah `report-uri`/`report-to` ke header Report-Only.
- Tambah env `CSP_MODE` + `CSP_REPORT_URI` di `src/config.rs` dan `src/middleware/security.rs`.
- **Gerbang P0**: build hijau, header Report-Only memuat `report-uri`, log menerima laporan dari satu klik uji.

### P1 — Nonce untuk blok `<script>` inline

- Generate nonce per request (16 byte acak base64), simpan di request extension, expose ke template sebagai `csp_nonce`.
- `security.rs`: `script-src 'self' 'nonce-<n>'` (saat enforce), nonce tetap dikirim saat report agar konsisten.
- Ubah 8 blok `<script>` di 7 template menjadi `<script nonce="{{ csp_nonce }}">`.
- **Gerbang P1**: tidak ada console error "Refused to execute inline script" pada semua halaman yang punya blok inline.

### P2 — Runtime delegation + helper

- File baru `app-rust/app/static/js/core/csp_events.js` (dimuat sebelum modul lain):
  - Delegasi `document` untuk `click`, `change`, `input`, `submit`, `keydown`, `error` (capture), `load`.
  - Atribut kontrak: `data-on-<event>="Ns.fn"` + `data-on-<event>-args='[json]'`.
  - Resolusi fungsi via path string (`window.Ns.fn`), tanpa eval; `fn.apply(el, args)`.
  - `event` disisipkan sebagai argumen terakhir bila handler lama membutuhkannya (ditandai `data-on-<event>-event="1"`).
- Helper konversi argumen: string kutip tunggal → JSON string, angka/boolean apa adanya, template minijinja tetap dirender server-side lalu di-escape ke JSON.
- **Gerbang P2**: pilot `kasir/tabs/settings.html` (74 handler) berfungsi 100% dengan `script-src 'self'` Report-Only dan nol violation untuk halaman itu.

### P3 — Codemod kategori sederhana

- Skrip sekali pakai: `onclick="Foo.bar(a, 'b')"` → `data-on-click="Foo.bar" data-on-click-args='["a","b"]'`.
- Hanya pola panggilan fungsi tunggal tanpa operator; sisanya masuk daftar manual.
- Jalankan per direktori, commit per batch, `node --check` + smoke test per batch.
- **Gerbang P3**: seluruh handler sederhana (perkiraan 60–70% dari 854) termigrasi; tidak ada atribut `on*` dengan pola panggilan sederhana tersisa.

### P4 — Manual kategori kompleks (132)

- `onerror="this.onerror=null;this.src=..."` → method modul `Media.onError` + `data-on-error`.
- `oninput="this.value=..."`, `onsubmit="return false"`, `if (...)`, assignment, dan rantai pernyataan → fungsi bernama di modul pemilik.
- Prioritaskan file dengan handler terbanyak lebih dulu; satu commit per file.
- **Gerbang P4**: `grep` tidak menemukan `\son[a-z]+\s*=` di `app/templates` dan `app/static/js`.

### P5 — Verifikasi matriks UI

- Checklist per tab kasir, modal (buka/tutup/submit), halaman publik (games, TV, member), dan alur uang (buka sesi, tambah menu, bayar, struk, refund).
- Uji khusus: gambar dengan URL rusak (fallback `onerror`), form submit, keyboard Enter, klik kanan context menu dashboard.
- **Gerbang P5**: nol violation di log untuk seluruh matriks; nol error console.

### P6 — Enforce

- `CSP_MODE=enforce`: header `content-security-policy` (bukan report-only), `report-uri` tetap aktif.
- Pantau log 24 jam; bila ada violation, kembalikan `CSP_MODE=report` (rollback tanpa deploy kode).
- Hapus `report-only` path setelah 7 hari bersih.
- **Gerbang keluar**: enforcement aktif di production, log violation kosong 7 hari, dokumentasi (`app-rust/AGENTS.md`, `DOCUMENTATION.md`) menyebut `CSP_MODE` dan kontrak `data-on-*`.

## Estimasi

- P0: 0,5 hari
- P1: 0,5 hari
- P2 + pilot: 1 hari
- P3: 1–2 hari
- P4: 2–4 hari
- P5: 2–3 hari
- P6: 0,5 hari + 7 hari observasi

Total kerja aktif: **7–11 hari**, dengan periode observasi terpisah.

## Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Handler gagal senyap setelah delegasi | Pilot satu file; bandingkan klik per tombol; log `data-on-*` tak ter-resolve di console saat Report-Only |
| `this` berubah makna | `fn.apply(el, args)`; review manual untuk handler yang memakai `this` |
| `event` implisit hilang | `data-on-*-event="1"`; uji keyboard dan context menu |
| `onerror` gambar tanpa fallback | Uji dengan URL rusak; fallback tetap `this.src` di method bernama |
| Template di-embed, rebuild lambat | Batch per direktori; build sekali per commit |
| Violation baru dari browser lain | Log `user-agent`; jangan enforce sebelum 7 hari bersih |

## Definition of done

1. Tidak ada atribut `on*` di template maupun JS.
2. Tidak ada blok `<script>` inline tanpa nonce.
3. Header enforcing aktif, `report-uri` tetap ada.
4. Log violation kosong 7 hari.
5. Dokumentasi diperbarui.
