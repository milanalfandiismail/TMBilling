<!-- markdownlint-disable MD033 MD041 -->
<p align="center">
  <img src="tm.png" alt="TMBilling" width="360" />
</p>

<h1 align="center">🖥️ TMBilling</h1>

<p align="center">
  <strong>Sistem Manajemen Billing Warnet & Game Center Modern (Enterprise Grade)</strong>
  <br />
  Backend Rust (axum) · Frontend Modular Vanilla JS · WarnetAgent GPUI & Android TV · TightVNC
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/Version-v2.0.10-blue.svg?style=flat-square" />
  <img alt="Rust" src="https://img.shields.io/badge/Rust-stable-DEA584?style=flat-square&logo=rust" />
  <img alt="axum" src="https://img.shields.io/badge/axum-0.8-000000?style=flat-square" />
  <img alt="GPUI" src="https://img.shields.io/badge/Client-GPUI%20(Rust)-orange?style=flat-square" />
  <img alt="Android TV" src="https://img.shields.io/badge/Client-Android%20TV-green?style=flat-square&logo=android" />
  <img alt="Database" src="https://img.shields.io/badge/Database-SQLite%20WAL-003B57?style=flat-square&logo=sqlite" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green.svg?style=flat-square" />
</p>

---

## 📖 Tentang TMBilling

**TMBilling** adalah solusi manajemen operasional terpadu untuk warnet, cybercafe, dan arena esports modern. Dirancang dengan arsitektur **3-Layer Separation of Concerns (SoC)** yang tangguh, sistem ini mengintegrasikan server billing kasir, kasir kantin/FnB terpadu, kendali jarak jauh (remote control TightVNC berbasis web), monitoring hardware baseline anti-maling, dan pertahanan klien 5-lapis (*5-Layer Anti-Tamper Security*).

> 📚 **Dokumentasi Lengkap (Single Source of Truth):**  
> Untuk panduan arsitektur mendalam, spesifikasi fitur lengkap, katalog 251 pendaftaran route API, dan skema database, buka **[app-rust/DOCUMENTATION.md](app-rust/DOCUMENTATION.md)**.

---

## ✨ Sorotan Fitur Utama (v2.0.10)

- 🔐 **Zero-Config Out-of-the-Box Security**: Instalasi instan tanpa konfigurasi manual yang rumit. Server otomatis meng-generate `SECRET_KEY` kuat 64-hex persisten ke `.env`, membuat password superadmin acak sekali-pakai (`initial_admin.txt`), auto-generate password VNC unik, dan memproteksi pembaruan sistem via URL Whitelist anti-SSRF.
- ☁️ **Cloudflare Tunnel & Remote Access**: Akses dashboard kasir & owner dari internet secara instan tanpa perlu port-forwarding router atau IP publik statis.
- ⚡ **Multi-PC Selection & Batch Actions (`remoteBatch`)**: Seleksi banyak PC sekaligus (drag select/checkbox) untuk Shutdown, Restart, Kunci, Pindah PC, atau Terapkan Paket promosi secara massal.
- 🖥️ **TightVNC Remote Control + Dual-Clipboard Sync**: Kendalikan layar, keyboard, dan mouse PC klien langsung dari browser web kasir dengan sinkronisasi clipboard teks dua arah otomatis (Port 5900 Loopback).
- 🔌 **Blackout Auto-Recovery System**: Toleransi pemadaman listrik otomatis. Durasi dan saldo pelanggan tidak hilang ketika terjadi mati lampu mendadak (*Auto Session Resume*).
- 🛡️ **5-Layer WarnetAgent Anti-Tamper Security**: Proteksi klien berlapis menggunakan Win32 Low-level Hooks, Kiosk lockdown, integritas Registry SHA-256 Hashes Dual-Hive (`HKCU` & `HKLM`), dan Watchdog Supervisor Daemon (`MGCTM.exe`).
- 🔍 **Hardware Baseline & Theft Alerts**: Snapshot spesifikasi hardware (CPU, GPU, RAM, Disk serials) untuk mendeteksi penggantian atau pencurian sparepart PC secara *real-time*.
- 🔒 **Kunci Meja AFK / Istirahat Sementara (Screen Lock)**: Fitur penguncian layar PC klien saat ditinggal istirahat dengan tampilan hitam polos minimalis, countdown billing real-time, autentikasi password member / PIN guest, remote control kasir, dan master unlock.
- 💼 **Shift Kasir & Hitung Buta (*Blind Cash Reconciliation*)**: Sistem serah terima shift anti-manipulasi kasir dengan input modal awal dinamis, *blind count* uang fisik laci, auto-audit selisih (surplus/defisit), cetak struk handover thermal 58mm, dan fitur *Admin Force Close*.
- 🍔 **POS Kantin & Log Mutasi Stok Inventaris**: Kasir penjualan makanan/minuman dengan stok unlimited/limited, audit log mutasi stok (`MenuStockLog`), restock barang, multi-payment (Tunai/QRIS/Transfer), dan cetak struk thermal 58mm/80mm.
- 📂 **Process Monitor**: Pantau dan matikan proses aplikasi yang not-responding dari jarak jauh.
- 🗂️ **Arsip vs Hapus Permanen Terpisah**: Setiap PC, paket, member, user, game, grup, dan menu punya dua aksi berbeda — arsip (nonaktifkan, bisa dipulihkan) dan hapus permanen yang meminta konfirmasi centang, melepas relasi riwayat tanpa menghapus data transaksi. Semua data terarsip terkumpul di tab **Data Diarsipkan** dengan pill kategori + pill grup, footer `Total N arsip`, dan tombol pulihkan yang langsung menyegarkan daftar.
- 📱 **Responsive Dual-Layout**: Antarmuka adaptif untuk layar 1024px, 1920px Full HD, serta layar sentuh tablet/smartphone.

---

## 📦 Struktur Repositori

```text
c:\Project GIT\TMBilling
├── app-rust/                   # Backend Rust 2.0.10 (biner tmbilling-server.exe)
│   ├── Cargo.toml              # Single Source of Version (2.0.10)
│   ├── src/                    # 63 file route (251 pendaftaran .route()), 67 file service, repositories, models, db
│   ├── app/                    # Aset frontend yang di-embed ke biner (Vanilla ES6 + Jinja2)
│   ├── migrations/             # Skema head 24 tabel + 33 indeks relasional & performa
│   └── tests/                  # 17 suite contract + 6 suite unit (23 total)
├── WarnetAgent/                # Klien Aktif
│   ├── TMBilling/              # Klien PC GPUI Modern (Rust 2.0.10, Zed GPUI framework)
│   ├── TMBillingAndroidTV/     # Klien TV Rental PS (Kotlin + Jetpack Compose 2.0.10)
│   ├── MGCTM/ & mtm/           # Watchdog supervisor daemon
│   └── TMBilling_Monitor/ & TMBilling_Uninstaller/
├── archive-1.6.5/              # Server Python 1.6.5 & Klien Tauri 1.6.5 (arsip referensi)
├── docs/                       # Dokumentasi & referensi
│   ├── RUST_MIGRATION.md       # Arsitektur, upgrade & rollback
│   ├── design/                 # Spesifikasi desain launcher
│   ├── performance/            # Baseline performa & pengukuran
│   ├── references/             # Referensi GPUI, Tailwind, Tauri
│   └── superpowers/            # Arsip rencana kerja & spesifikasi
├── build_and_deploy.bat        # Kompilasi biner klien & aset CSS
├── CHANGELOG.md
└── README.md
```

---
## 🚀 Panduan Instalasi & Pengoperasian Cepat

### Prasyarat Sistem:
- **Server Billing**: Windows 10/11 / Windows Server x86_64, browser dashboard Chrome/Edge 111+ (CSS Tailwind 4 memakai OKLCH & `@property`).
- **PC Klien Warnet**: Windows 10/11 64-bit (klien native Rust GPUI, tanpa dependensi WebView2 Runtime).
- **Pengembang**: Rust stable (MSVC) + Visual Studio Build Tools, Node.js 20+ (Tailwind CLI 4).

---

### 1. Setup & Menjalankan Server Billing (Komputer Server / Kasir)
1. **Unduh Paket Server**:
   Unduh `TMBilling_Server_Setup_v2.0.10.exe` (wizard) atau `TMBilling_Server_v2.0.10.zip` (manual) dari **[GitHub Releases](https://github.com/milanalfandiismail/TMBilling/releases)** lalu verifikasi dengan `SHA256SUMS.txt`.
2. **Instalasi Server**:
   - **Wizard (disarankan)**: jalankan `TMBilling_Server_Setup_v2.0.10.exe`, isi port, `CLIENT_API_KEY`, dan akun admin, lalu selesaikan wizard. Autostart memakai shortcut di folder Startup dengan WorkingDirectory folder aplikasi.
   - **Manual**: ekstrak paket ZIP ke komputer server (contoh: `C:\TMBilling`), lalu jalankan:
     ```cmd
     install_server.bat
     ```
     > Skrip menyiapkan direktori runtime, menggabungkan `.env` tanpa menghapus nilai lain (kecuali `PORT` dan `CLIENT_API_KEY` yang ditanyakan), menjalankan `--init-admin`, dan mendaftarkan shortcut autostart di folder Startup.
3. **Menyalakan Server**:
   ```cmd
   tmbilling-server.exe
   ```
   > Server berjalan di `0.0.0.0:7015` (ikon tray tersedia). Buka **`http://localhost:7015`**.
   > Kredensial superadmin awal dibuat acak saat pertama kali jalan dan dicetak ke `initial_admin.txt` di root aplikasi. Login lalu segera ganti di **Manajemen Staff**.
   > Jalankan `tmbilling-server.exe --init` bila hanya ingin menyiapkan `.env` dan `instance/` tanpa melayani request, atau `tmbilling-server.exe --init-admin <username> <password>` untuk membuat/memperbarui akun admin awal secara non-interaktif.
4. **Menghentikan Server**:
   Klik kanan ikon tray → **Keluar**, atau:
   ```powershell
   Get-Process tmbilling-server -ErrorAction SilentlyContinue | Stop-Process -Force
   ```
5. **Cara Pembaruan / Update Versi Server**:
   - **1-Klik dari Dashboard**: menu **Pengaturan > Migrasi & Update** → cek GitHub → mulai update. Biner lama berhenti, ZIP ditukar (`--apply-update`), lalu server menyala lagi. `.env`, `instance/`, `app\static\uploads`, dan `backups/` tidak ditimpa (update di-merge).
   - **Manual via `update.bat`**:
     ```cmd
     update.bat TMBilling_Server_v2.0.10.zip
     ```
     atau drag-and-drop ZIP ke `update.bat`.

6. **Backup, Rollback & Retensi Data**:
   - **Backup sebelum update/uninstall**: salin `instance\warnet.db` (beserta `instance\warnet.db-wal` dan `instance\warnet.db-shm` bila ada), folder `app\static\uploads`, `backups`, `logs`, `client-update`, dan file `.env` ke media terpisah.
   - **Restore / rollback**: hentikan server, simpan salinan folder saat ini, salin kembali file backup ke lokasi semula, lalu jalankan `tmbilling-server.exe`.
   - Uninstaller server menghapus seluruh isi folder aplikasi (termasuk `app\static`/uploads, `logs`, dan `client-update`) serta data `instance` lain; hanya `.env`, `instance\warnet.db*`, dan folder `backups` yang dipertahankan. Data tetap perlu dibackup sebelum upgrade besar.

> Instalasi baru selalu memakai paket Rust di atas; tidak ada jalur server lain.

---
### 2. Setup & Instalasi WarnetAgent (PC Klien Warnet)

1. **Unduh Paket Klien**:
   Unduh `TMBilling_Client_Setup_v2.0.10.exe` (wizard) atau `TMBilling_Client_v2.0.10.zip` (manual) dari halaman **[GitHub Releases](https://github.com/milanalfandiismail/TMBilling/releases)**. Untuk instalasi manual, ekstrak ke PC Klien *(atau salin isi folder `WarnetAgent\Deploy` jika Anda mengunduh full repository)*.
2. **Wizard (disarankan)**: jalankan `TMBilling_Client_Setup_v2.0.10.exe` lalu isi konfigurasi. **Manual**: klik kanan **`install.bat`** → **Run as administrator**.
3. Masukkan **IP Server Billing** saat diminta (contoh: `192.168.1.100`). Port default `7015` akan otomatis digunakan *(kecuali jika Anda mengubah port server billing, Anda dapat memasukkan format `IP:PORT`, contoh: `192.168.1.100:8080`)*. Masukkan juga **API Key** yang dapat Anda cek dan kelola di dashboard server melalui menu **Sidebar > Pengaturan > Umum & Keamanan > API Key System (Client API Key)**.

> [!WARNING]
> **PENTING — KEAMANAN API KEY & KREDENSIAL DARURAT:**
> - **Wajib Ganti Default API Key**: Jangan gunakan API Key bawaan (`TM2026QWERTY-api-key`). Anda dapat melihat dan mengubah API Key secara praktis langsung dari dashboard di menu **Sidebar > Pengaturan > Umum & Keamanan > API Key System**, lalu klik **Simpan API Key** *(atau bagi yang memahami konfigurasi server, dapat langsung menyesuaikan variabel `CLIENT_API_KEY` pada file `.env`)*. Pastikan API Key yang diinput pada PC klien sama persis dengan yang ada di server dan selalu jaga kerahasiaannya.
> - **Wajib Ganti Emergency User & Password**: Saat installer menanyakan kredensial admin darurat (*Emergency Access*), harap segera ubah dari nilai default (`TMBilling` / `TM123qaz!@#`) untuk mencegah akses darurat tak sah di PC klien.
> - **Wajib Hapus / Amankan Berkas `admin_credentials.txt`**: Setelah instalasi selesai, installer membuat catatan kredensial `admin_credentials.txt` di folder instalasi (contoh: `C:\TMBILLING\admin_credentials.txt`). **Segera catat kredensial tersebut lalu hapus berkasnya (atau pindahkan ke tempat aman admin)** agar tidak terlihat atau diakses oleh pengguna/pelanggan di PC klien!

4. **Otomatisasi Instalasi**:
   - Skrip menyalin seluruh binary (`TMBilling.exe`, `MGCTM.exe`, `TMMonitor.exe`, `mtm.exe`, `TightVNC`).
   - Mendaftarkan konfigurasi Registry Windows (`HKCU` & `HKLM`) dan TightVNC port `5900` loopback.
   - Menambahkan aturan Windows Defender Firewall otomatis untuk port 5900 dan executable.
   - Mendaftarkan shortcut Startup Windows agar agen otomatis aktif saat PC booting.
   - Menghitung hash SHA-256 binary untuk proteksi integritas dan langsung menjalankan agen di background.

5. **Cara Pembaruan / Update Versi Klien**:
   Klien yang sudah memuat fitur update dapat diperbarui dari dashboard tanpa menyentuh PC:
   1. Admin menaruh `TMBilling.exe` versi baru di `<folder server>/client-update/TMBilling.exe`.
   2. Kasir klik kanan PC di dashboard lalu pilih **Update Klien**. Klien mengunduh paket, memverifikasi SHA-256, mengganti exe dengan rename atomik, menulis ulang `Hash_TMBilling`, lalu keluar dan dihidupkan lagi oleh watchdog dalam ≤5 detik.
   3. PC yang masih memakai klien lama (belum punya fitur update) harus di-`install.bat` sekali secara manual; setelah itu pembaruan berikutnya bisa dari dashboard.

   Fallback bila exe baru gagal start: salin `TMBilling.old.exe` menjadi `TMBilling.exe` di PC tersebut, tulis ulang nilai `Hash_TMBilling` dengan hash berkas itu, lalu jalankan klien kembali.

6. **Uninstalasi Klien**:
   Jalankan shortcut **Uninstall TMBilling Client** di Start Menu (atau **`TMBilling_Uninstaller.exe`** / `uninstall.bat`) untuk meluncurkan panel uninstalasi aman.

---

### 3. Panduan Pengembang (Developer & Build Pipeline)
1. **Clone Repositori**:
   ```bash
   git clone https://github.com/milanalfandiismail/TMBilling.git
   cd TMBilling
   ```
2. **Build Backend Rust**:
   ```cmd
   cd app-rust
   cargo build --release
   ```
   > Hasil: `app-rust\target\release\tmbilling-server.exe`. Hentikan server yang sedang berjalan sebelum build (Windows mengunci biner).
3. **Menjalankan Test Backend Rust**:
   ```cmd
   cd app-rust
   cargo test -j 2 -- --test-threads=2
   ```
   > 17 suite kontrak (`tests/contract/`) + 6 suite unit (`tests/unit/`). Satu suite: `cargo test --test sesi_test -- --nocapture`.
4. **Merilis Paket Server**:
   Jalankan `installer\build_release.bat` (butuh Inno Setup 6 `ISCC.exe`). Artefak di `installer\output\release\`: `TMBilling_Server_Setup_v<versi>.exe`, `TMBilling_Client_Setup_v<versi>.exe`, `TMBilling_Server_v<versi>.zip`, `TMBilling_Client_v<versi>.zip`, `TMBilling.exe`, dan `SHA256SUMS.txt`.
   > Ikon Setup dan shortcut memakai `installer/assets/server/app-icon.ico` (server) dan `installer/assets/client/app-icon.ico` (klien); uninstaller server mempertahankan `.env`, `warnet.db*` di folder `instance`, dan folder `backups`.
5. **Frontend & Klien**:
   ```cmd
   cd app-rust
   npm install
   npm run build:css
   cd ..
   build_and_deploy.bat
   ```
   > `build_and_deploy.bat` mengompilasi klien GPUI Rust (`TMBilling`, `TMGameLauncher`), watchdog (`MGCTM`, `mtm`), `TMMonitor`, `TMBilling_Uninstaller`, dan `TMLHMService` (C#), lalu menyalin biner ke `WarnetAgent\Deploy\`.
6. **E2E Browser (Playwright) — Arsip**:
   > Proyek aktif 2.0.10 tidak memiliki skrip `npm run test:e2e` maupun folder `tests/e2e/`. Suite E2E Playwright 1.6.5 hanya tersedia sebagai referensi historis di `archive-1.6.5/tests/`.

---
## 📚 Navigasi Dokumentasi

| Dokumen | Deskripsi |
| :--- | :--- |
| **[app-rust/DOCUMENTATION.md](app-rust/DOCUMENTATION.md)** | **Master Dokumentasi Teknis (Single Source of Truth)** — Memuat arsitektur sistem, 26 direktori domain route (63 file route, 251 pendaftaran `.route(`), skema 24 tabel, panduan backend Rust/frontend/klien, dan spesifikasi VNC bridge. |
| **[CHANGELOG.md](CHANGELOG.md)** | **Catatan Rilis** — Riwayat log perubahan dan rilis; entri terbaru mengikuti versi `app-rust/Cargo.toml`. |

---

## 📜 Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).
