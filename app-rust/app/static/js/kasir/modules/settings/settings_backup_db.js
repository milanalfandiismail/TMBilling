window.SettingsGeneral = window.SettingsGeneral || {};
Object.assign(window.SettingsGeneral, {
    async saveBackupToggle(key, el) {
        try {
            const val = el.checked ? 'true' : 'false';
            await API.request(`/api/v1/kasir/settings/${key}`, {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            Toast.success('Status provider berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan status provider: ' + err.message);
            el.checked = !el.checked; // Revert
        }
    },

    async saveProviderConfig(provider) {
        let configs = {};
        if (provider === 'discord') {
            configs['backup_discord_webhook_url'] = document.getElementById('backup-discord-url').value;
        } else if (provider === 'webdav') {
            configs['backup_webdav_url'] = document.getElementById('backup-webdav-url').value;
            configs['backup_webdav_username'] = document.getElementById('backup-webdav-user').value;
            configs['backup_webdav_password'] = document.getElementById('backup-webdav-pass').value;
        } else if (provider === 'gdrive') {
            configs['backup_gdrive_client_id'] = document.getElementById('backup-gdrive-client-id').value;
            configs['backup_gdrive_client_secret'] = document.getElementById('backup-gdrive-client-secret').value;
            configs['backup_gdrive_refresh_token'] = document.getElementById('backup-gdrive-refresh-token').value;
            configs['backup_gdrive_folder_id'] = document.getElementById('backup-gdrive-folder-id').value;
        } else if (provider === 'nas') {
            configs['backup_nas_path'] = document.getElementById('backup-nas-path').value;
        }

        Toast.success('Menyimpan konfigurasi...');
        try {
            for (const key of Object.keys(configs)) {
                await API.request(`/api/v1/kasir/settings/${key}`, {
                    method: 'PUT',
                    body: JSON.stringify({ value: configs[key] })
                });
            }
            Toast.success(`Konfigurasi ${provider.toUpperCase()} berhasil disimpan!`);
        } catch (err) {
            Toast.error('Gagal menyimpan konfigurasi: ' + err.message);
        }
    },

    async testProviderConnection(provider) {
        let payload = {};
        if (provider === 'discord') {
            payload['url'] = document.getElementById('backup-discord-url').value;
        } else if (provider === 'webdav') {
            payload['url'] = document.getElementById('backup-webdav-url').value;
            payload['username'] = document.getElementById('backup-webdav-user').value;
            payload['password'] = document.getElementById('backup-webdav-pass').value;
        } else if (provider === 'gdrive') {
            payload['client_id'] = document.getElementById('backup-gdrive-client-id').value;
            payload['client_secret'] = document.getElementById('backup-gdrive-client-secret').value;
            payload['refresh_token'] = document.getElementById('backup-gdrive-refresh-token').value;
            payload['folder_id'] = document.getElementById('backup-gdrive-folder-id').value;
        } else if (provider === 'nas') {
            payload['path'] = document.getElementById('backup-nas-path').value;
        }

        Toast.success(`Menguji koneksi ${provider.toUpperCase()}...`);
        try {
            const res = await API.request('/api/v1/kasir/backup/test-connection', {
                method: 'POST',
                body: JSON.stringify({ provider, ...payload })
            });
            if (res.success) {
                Toast.success(res.message || 'Koneksi Berhasil!');
            } else {
                Toast.error(res.error || 'Koneksi Gagal!');
            }
        } catch (err) {
            Toast.error('Error saat tes koneksi: ' + err.message);
        }
    },

    async triggerBackupNow() {
        Toast.success('Mengeksekusi backup cloud & lokal...');
        try {
            const res = await API.request('/api/v1/kasir/backup/trigger', { method: 'POST' });
            if (res.success) {
                await this.pollBackupStatus();
            }
        } catch (err) {
            Toast.error('Gagal melakukan backup: ' + err.message);
        }
    },

    async pollBackupStatus() {
        for (;;) {
            await new Promise(r => setTimeout(r, 2000));
            let res;
            try {
                res = await API.request('/api/v1/kasir/backup/manual/status');
            } catch (err) {
                Toast.error('Gagal memantau status backup: ' + err.message);
                return;
            }
            if (res.status === 'succeeded') {
                Toast.success('Backup berhasil diselesaikan!');
                this.loadBackupFiles();
                return;
            }
            if (res.status === 'partial') {
                Toast.warning(res.message || 'Backup lokal selesai, unggah cloud gagal');
                this.loadBackupFiles();
                return;
            }
            if (res.status === 'failed') {
                Toast.error(res.message || 'Backup gagal');
                return;
            }
        }
    },

    _backupFiles: [],
    _backupPage: 1,

    async loadBackupFiles() {
        const tbody = document.getElementById('backup-files-table-body');
        if (!tbody) return;
        try {
            const res = await API.request('/api/v1/kasir/backup/list');
            if (res.success) {
                this._backupFiles = Array.isArray(res.backups) ? res.backups : [];
                this._backupPage = 1;
                this.renderBackupPage();
            }
        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-red-500 font-sans">Gagal memuat berkas: ${Utils.escapeHtml(err.message)}</td></tr>`;
        }
    },

    renderBackupPage() {
        const tbody = document.getElementById('backup-files-table-body');
        if (!tbody) return;
        const files = Array.isArray(this._backupFiles) ? this._backupFiles : [];
        const pageSize = 5;
        const totalPages = Math.max(1, Math.ceil(files.length / pageSize));
        this._backupPage = Math.min(Math.max(1, this._backupPage || 1), totalPages);
        const page = this._backupPage;
        const start = (page - 1) * pageSize;
        const pageFiles = files.slice(start, start + pageSize);

        if (!pageFiles.length) {
            tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-neutral-400 text-xs xl:text-sm 2xl:text-base font-sans">Tidak ada berkas backup di server.</td></tr>`;
            return;
        }

        const rows = pageFiles.map(b => `
                    <tr class="border-b border-[#1c1c1c] hover:bg-[#070707] transition-colors">
                        <td class="py-2 sm:py-2.5 xl:py-3 px-2 sm:px-2.5 xl:px-4 text-neutral-200">
                            <div class="flex items-center gap-2 min-w-0">
                                <i class="fa-solid fa-file-zipper text-emerald-400 text-xs xl:text-sm shrink-0"></i>
                                <div class="min-w-0 flex-1">
                                    <div class="font-bold font-mono text-xs xl:text-sm 2xl:text-base truncate max-w-[calc(100vw-165px)] md:max-w-none md:whitespace-nowrap" title="${Utils.escapeHtml(b.filename)}">
                                        ${Utils.escapeHtml(b.filename)}
                                    </div>
                                    <div class="md:hidden flex items-center gap-1.5 mt-0.5 text-[10px] text-neutral-400 font-mono">
                                        <span>${Utils.escapeHtml(b.created_at)}</span>
                                        <span class="text-neutral-600">&bull;</span>
                                        <span class="text-neutral-300 font-semibold">${Utils.escapeHtml(b.size_mb)} MB</span>
                                    </div>
                                </div>
                            </div>
                        </td>
                        <td class="hidden md:table-cell py-2 sm:py-2.5 xl:py-3 px-2 sm:px-2.5 xl:px-4 text-neutral-400 text-[10px] sm:text-xs xl:text-xs 2xl:text-sm font-mono whitespace-nowrap">
                            ${Utils.escapeHtml(b.created_at)}
                        </td>
                        <td class="hidden md:table-cell py-2 sm:py-2.5 xl:py-3 px-2 sm:px-2.5 xl:px-4 text-neutral-300 text-[10px] sm:text-xs xl:text-sm 2xl:text-base font-mono whitespace-nowrap">
                            ${Utils.escapeHtml(b.size_mb)} MB
                        </td>
                        <td class="py-2 sm:py-2.5 xl:py-3 px-2 sm:px-2.5 xl:px-4 text-right whitespace-nowrap shrink-0">
                            <div class="flex items-center justify-end gap-1 sm:gap-1.5 xl:gap-2">
                                <button  data-on-click="Settings.downloadBackup" data-on-click-args='${JSON.stringify([Utils.escapeHtml(b.filename)]).split("'").join("&#39;")}' class="p-1.5 md:px-2.5 md:py-1 xl:px-3 xl:py-1.5 bg-neutral-200 hover:bg-neutral-300 text-black text-xs xl:text-xs 2xl:text-sm font-bold rounded transition-colors active:scale-95 shadow-sm inline-flex items-center gap-1.5" title="Unduh Berkas Backup">
                                    <i class="fa-solid fa-download text-[11px] xl:text-xs 2xl:text-sm"></i>
                                    <span class="hidden md:inline">Unduh</span>
                                </button>
                                <button  data-on-click="Settings.restoreBackup" data-on-click-args='${JSON.stringify([Utils.escapeHtml(b.filename)]).split("'").join("&#39;")}' class="p-1.5 md:px-2.5 md:py-1 xl:px-3 xl:py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs xl:text-xs 2xl:text-sm font-bold rounded transition-colors active:scale-95 inline-flex items-center gap-1.5" title="Restore Database dari Berkas Ini">
                                    <i class="fa-solid fa-rotate-left text-[11px] xl:text-xs 2xl:text-sm"></i>
                                    <span class="hidden md:inline">Restore</span>
                                </button>
                                <button  data-on-click="Settings.deleteBackup" data-on-click-args='${JSON.stringify([Utils.escapeHtml(b.filename)]).split("'").join("&#39;")}' class="p-1.5 md:px-2.5 md:py-1 xl:px-3 xl:py-1.5 bg-red-950/40 hover:bg-red-900/40 border border-red-900/50 text-red-400 text-xs xl:text-xs 2xl:text-sm font-bold rounded transition-colors active:scale-95 inline-flex items-center gap-1.5" title="Hapus Berkas Backup">
                                    <i class="fa-solid fa-trash-can text-[11px] xl:text-xs 2xl:text-sm"></i>
                                    <span class="hidden md:inline">Hapus</span>
                                </button>
                            </div>
                        </td>
                    </tr>`).join('');

        const from = start + 1;
        const to = start + pageFiles.length;
        const pager = `
                    <tr class="border-t border-[#1c1c1c] bg-[#070707]">
                        <td colspan="4" class="py-2 sm:py-2.5 xl:py-3 px-2 sm:px-2.5 xl:px-4">
                            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 font-sans">
                                <span class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-500">
                                    Menampilkan <span class="text-neutral-300 font-mono">${from}–${to}</span> dari <span class="text-neutral-300 font-mono">${files.length}</span> berkas
                                </span>
                                <div class="flex items-center gap-1.5 sm:gap-2">
                                    <button type="button"  data-on-click="Settings.setBackupPage" data-on-click-args='[-1]' ${page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 xl:py-1.5 rounded border border-[#262626] bg-[#111] text-[10px] sm:text-xs xl:text-sm font-bold text-neutral-300 hover:bg-[#171717] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1">
                                        <i class="fa-solid fa-chevron-left text-[10px] sm:text-xs"></i><span>Sebelumnya</span>
                                    </button>
                                    <span class="px-1.5 text-[10px] sm:text-xs xl:text-sm font-mono text-neutral-400"><span class="text-neutral-200">${page}</span> / ${totalPages}</span>
                                    <button type="button"  data-on-click="Settings.setBackupPage" data-on-click-args='[1]' ${page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 xl:py-1.5 rounded border border-[#262626] bg-[#111] text-[10px] sm:text-xs xl:text-sm font-bold text-neutral-300 hover:bg-[#171717] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1">
                                        <span>Berikutnya</span><i class="fa-solid fa-chevron-right text-[10px] sm:text-xs"></i>
                                    </button>
                                </div>
                            </div>
                        </td>
                    </tr>`;
        tbody.innerHTML = rows + pager;
    },

    setBackupPage(delta) {
        const totalPages = Math.max(1, Math.ceil(((this._backupFiles || []).length) / 5));
        this._backupPage = Math.min(Math.max(1, (this._backupPage || 1) + delta), totalPages);
        this.renderBackupPage();
    },

    downloadBackup(filename) {
        window.location.href = `/api/v1/kasir/backup/download/${filename}`;
    },

    async restoreBackup(filename) {
        if (!confirm(`Restore database dari "${filename}"?\n\nData saat ini akan diganti dengan isi berkas backup. Backup pengaman dibuat otomatis sebelum proses restore.`)) {
            return;
        }
        if (!confirm("PERINGATAN: seluruh sesi PC yang sedang berjalan akan hilang dan tidak tercatat pada database hasil restore. Lanjutkan?")) {
            return;
        }
        try {
            const res = await API.request(`/api/v1/kasir/backup/restore/${filename}`, {
                method: 'POST',
                body: JSON.stringify({ confirm: true, confirm_active_sessions: true })
            });
            if (res.success) {
                Toast.success(`Database direstore. Backup pengaman: ${res.safety_backup}`);
                this.loadBackupFiles();
                setTimeout(() => window.location.reload(), 2000);
            }
        } catch (err) {
            Toast.error('Gagal restore database: ' + err.message);
        }
    },

    async deleteBackup(filename) {
        if (!confirm(`Apakah Anda yakin ingin menghapus berkas backup "${filename}" secara permanen dari server?`)) {
            return;
        }
        try {
            const res = await API.request(`/api/v1/kasir/backup/delete/${filename}`, { method: 'DELETE' });
            if (res.success) {
                Toast.success(res.message);
                this.loadBackupFiles();
            }
        } catch (err) {
            Toast.error('Gagal menghapus berkas: ' + err.message);
        }
    },

    async loadDbStats() {
        try {
            const res = await API.request('/api/v1/kasir/settings/database/stats', { method: 'GET' });
            if (res && res.success && res.stats) {
                const s = res.stats;
                const elSize = document.getElementById('db-stat-size');
                const elStatus = document.getElementById('db-stat-status');
                const elHistory = document.getElementById('db-stat-history-count');
                const elLastArchive = document.getElementById('db-stat-last-archive');
                const elLastArchiveSub = document.getElementById('db-stat-last-archive-sub');

                if (elSize) elSize.textContent = s.db_size_human || '---';
                if (elStatus) {
                    elStatus.textContent = s.status === 'optimal' ? 'Optimal' : 'Perlu Pemeliharaan';
                    elStatus.className = s.status === 'optimal'
                        ? 'px-1.5 py-0.2 rounded text-[10px] sm:text-xs xl:text-xs 2xl:text-sm font-mono font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0'
                        : 'px-1.5 py-0.2 rounded text-[10px] sm:text-xs xl:text-xs 2xl:text-sm font-mono font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0';
                }
                if (elHistory) elHistory.textContent = (s.total_history_rows || 0).toLocaleString('id-ID');
                if (elLastArchive) {
                    elLastArchive.textContent = s.last_archive ? s.last_archive.date : 'Belum Ada';
                }
                if (elLastArchiveSub) {
                    if (s.last_archive) {
                        elLastArchiveSub.textContent = `(${s.last_archive.size_human})`;
                        const archiveCard = document.getElementById('db-stat-archive-card');
                        if (archiveCard) {
                            archiveCard.title = `Berkas: ${s.last_archive.filename} (${s.last_archive.size_human})`;
                        }
                    } else {
                        elLastArchiveSub.textContent = '';
                    }
                }
            }
        } catch (err) {
            console.warn('Gagal memuat statistik database:', err);
        }
        const retentionMonths = parseInt(document.getElementById('db-retention-months')?.value || '6', 10);
        this.updateCutoffDateDisplay(retentionMonths);
    },

    selectRetentionMonths(months) {
        const input = document.getElementById('db-retention-months');
        if (input) input.value = months;

        document.querySelectorAll('.db-retention-pill').forEach(btn => {
            const m = btn.getAttribute('data-months');
            if (m === months.toString()) {
                btn.className = 'db-retention-pill px-2.5 py-1.5 rounded text-[10px] sm:text-xs font-semibold border transition-all text-center bg-neutral-200 text-black border-neutral-200 shadow-sm font-bold';
            } else {
                btn.className = 'db-retention-pill px-2.5 py-1.5 rounded text-[10px] sm:text-xs font-semibold border transition-all text-center bg-[#171717] text-neutral-300 border-[#262626] hover:bg-[#222]';
            }
        });

        this.updateCutoffDateDisplay(months);
    },

    updateCutoffDateDisplay(months) {
        const d = new Date();
        d.setMonth(d.getMonth() - months);
        const monthsId = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const formatted = `${d.getDate()} ${monthsId[d.getMonth()]} ${d.getFullYear()}`;
        const el = document.getElementById('db-cutoff-date');
        if (el) el.textContent = formatted;
        return formatted;
    },

    async executeDbMaintenance() {
        const retentionInput = document.getElementById('db-retention-months');
        const retentionMonths = retentionInput ? parseInt(retentionInput.value, 10) : 6;
        const cutoffStr = this.updateCutoffDateDisplay(retentionMonths);

        const modalContent = `
            <div class="bg-[#111] border border-[#262626] rounded-xl p-5 sm:p-6 max-w-md w-full space-y-4">
                <div class="flex items-center gap-3 border-b border-[#222] pb-3">
                    <div class="w-10 h-10 rounded bg-amber-950/40 border border-amber-800/50 flex items-center justify-center text-amber-400 shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-sm sm:text-base font-bold text-neutral-100 uppercase tracking-wider">Konfirmasi Pembersihan</h3>
                        <p class="text-xs text-neutral-400">Pembersihan data histori &amp; optimasi VACUUM</p>
                    </div>
                </div>

                <div class="space-y-3 text-xs text-neutral-300">
                    <p>Anda akan membersihkan riwayat operasional yang berumur lebih dari <strong class="text-white font-bold underline underline-offset-2">${retentionMonths} Bulan</strong> (sebelum ${cutoffStr}).</p>
                    
                    <div class="p-3 bg-[#080808] border border-[#1c1c1c] rounded space-y-2 text-[11px]">
                        <div class="flex items-center gap-2 text-emerald-400">
                            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                            <span>Cadangan otomatis disimpan di <strong>backups/archive/</strong></span>
                        </div>
                        <div class="flex items-center gap-2 text-emerald-400">
                            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                            <span>Saldo &amp; data member <strong>100% aman (tidak disentuh)</strong></span>
                        </div>
                    </div>

                    <label class="flex items-start gap-2 pt-1 cursor-pointer select-none">
                        <input type="checkbox" id="db-confirm-check" class="mt-0.5 rounded bg-[#171717] border-[#333] text-white focus:ring-0">
                        <span class="text-neutral-300 text-[11px]">Saya memahami bahwa data sebelum tanggal tersebut akan diarsipkan &amp; dibersihkan.</span>
                    </label>
                </div>

                <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#222]">
                    <button type="button"  data-on-click="Modal.closeModal" class="px-3.5 py-1.5 rounded text-xs text-neutral-400 hover:text-white bg-[#171717] hover:bg-[#222] transition-colors">
                        Batalkan
                    </button>
                    <button type="button" id="btn-do-purge"  data-on-click="Settings.startPurgeProcess" data-on-click-args='${JSON.stringify([retentionMonths]).split("'").join("&#39;")}' disabled class="px-4 py-1.5 rounded text-xs font-bold bg-neutral-600 text-neutral-300 cursor-not-allowed transition-all flex items-center gap-1.5">
                        <span>Ya, Mulai Pembersihan</span>
                    </button>
                </div>
            </div>
        `;

        Modal.show(modalContent);
        setTimeout(() => {
            const check = document.getElementById('db-confirm-check');
            const btn = document.getElementById('btn-do-purge');
            if (check && btn) {
                check.addEventListener('change', () => {
                    btn.disabled = !check.checked;
                    if (check.checked) {
                        btn.className = 'px-4 py-1.5 rounded text-xs font-bold bg-neutral-200 text-black hover:bg-neutral-300 transition-all flex items-center gap-1.5 shadow-sm';
                    } else {
                        btn.className = 'px-4 py-1.5 rounded text-xs font-bold bg-neutral-600 text-neutral-300 cursor-not-allowed transition-all flex items-center gap-1.5';
                    }
                });
            }
        }, 50);
    },

    async startPurgeProcess(retentionMonths) {
        if (this._purging) return;
        this._purging = true;
        const btn = document.getElementById('btn-do-purge');
        const originalHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<svg class="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg><span>Memproses Backup &amp; VACUUM...</span>';
        }

        Toast.info('Sedang membuat backup & membersihkan histori...');

        try {
            const req = API.request('/api/v1/kasir/settings/database/purge-and-vacuum', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ retention_months: parseInt(retentionMonths, 10) })
            });
            const res = await Promise.race([
                req,
                new Promise((_, reject) => setTimeout(() => reject(new Error('Pembersihan melebihi 3 menit. Cek log server.')), 180000))
            ]);

            Modal.closeModal();

            if (res.success) {
                const initialStr = res.storage_stats ? res.storage_stats.initial_size_human : '0 B';
                const finalStr = res.storage_stats ? res.storage_stats.final_size_human : '0 B';
                const savedStr = res.storage_stats ? res.storage_stats.saved_space_human : '0 B';

                const totalRows = res.deleted_summary
                    ? Object.values(res.deleted_summary).reduce((a, b) => a + b, 0)
                    : 0;

                const vacuumFailed = res.vacuum_ok === false;
                const warnHtml = vacuumFailed ? `
                        <div class="p-2.5 bg-amber-950/40 border border-amber-800/60 rounded text-[11px] leading-relaxed text-amber-300">
                            Optimasi ukuran (VACUUM) belum berhasil${res.vacuum_error ? ': ' + res.vacuum_error : ''}.
                            Data sudah dibersihkan dan diarsipkan; ulangi pembersihan sekali lagi untuk menyusutkan file.
                        </div>` : '';

                if (vacuumFailed) {
                    Toast.info('Data dibersihkan, tetapi optimasi ukuran belum berhasil. Coba lagi.');
                } else {
                    Toast.success('Pembersihan & pemeliharaan database berhasil diselesaikan!');
                }

                const tableRowsHtml = res.deleted_summary
                    ? Object.entries(res.deleted_summary).map(([tbl, count]) => `
                        <tr class="border-b border-[#222]">
                            <td class="py-1.5 px-3 font-mono text-neutral-300">${tbl}</td>
                            <td class="py-1.5 px-3 text-right font-mono font-bold text-neutral-100">${(count || 0).toLocaleString('id-ID')}</td>
                        </tr>
                    `).join('')
                    : '';

                const modalHtml = `
                    <div class="bg-[#111] border border-[#2a2a2a] rounded-xl p-5 sm:p-6 max-w-lg w-full space-y-4">
                        <div class="flex items-center justify-between border-b border-[#2a2a2a] pb-3">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-lg bg-emerald-950/40 border border-emerald-900/50 flex items-center justify-center text-emerald-400 shrink-0">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                                    </svg>
                                </div>
                                <div>
                                    <h3 class="text-sm sm:text-base font-bold text-white uppercase tracking-wider">Pemeliharaan Selesai</h3>
                                    <p class="text-[11px] text-neutral-400">Database berhasil dibersihkan &amp; dioptimasi</p>
                                </div>
                            </div>
                            <button  data-on-click="Modal.closeModal" class="text-neutral-400 hover:text-white transition-colors">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>

                        <div class="grid grid-cols-3 gap-2 text-center">
                            <div class="bg-[#181818] p-2.5 rounded-lg border border-[#262626]">
                                <span class="text-[10px] text-neutral-400 uppercase font-medium block">Ukuran Awal</span>
                                <span class="text-xs sm:text-sm font-bold font-mono text-neutral-200">${initialStr}</span>
                            </div>
                            <div class="bg-[#181818] p-2.5 rounded-lg border border-[#262626]">
                                <span class="text-[10px] text-neutral-400 uppercase font-medium block">Ukuran Akhir</span>
                                <span class="text-xs sm:text-sm font-bold font-mono text-emerald-400">${finalStr}</span>
                            </div>
                            <div class="bg-[#181818] p-2.5 rounded-lg border border-[#262626]">
                                <span class="text-[10px] text-neutral-400 uppercase font-medium block">Ruang Hemat</span>
                                <span class="text-xs sm:text-sm font-bold font-mono text-emerald-400">${savedStr}</span>
                            </div>
                        </div>

                        ${warnHtml}

                        <div class="space-y-1.5">
                            <span class="text-[10px] text-neutral-400 uppercase font-bold tracking-wider">Rincian Data Yang Dibersihkan:</span>
                            <div class="bg-[#080808] border border-[#222] rounded overflow-hidden max-h-40 overflow-y-auto">
                                <table class="w-full text-xs">
                                    <tbody>
                                        ${tableRowsHtml}
                                        <tr class="bg-[#141414] font-bold">
                                            <td class="py-1.5 px-3 text-neutral-300">Total Baris Terhapus</td>
                                            <td class="py-1.5 px-3 text-right font-mono text-emerald-400">${totalRows.toLocaleString('id-ID')}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div class="p-2.5 bg-[#0a0a0a] border border-[#222] rounded flex items-center justify-between text-xs">
                            <div class="flex items-center gap-2 truncate text-neutral-300">
                                <svg class="w-4 h-4 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                                <span class="truncate text-[11px]">Arsip: <strong class="text-neutral-200 font-mono">${res.backup_file || 'cadangan.db'}</strong></span>
                            </div>
                            <span class="text-[10px] text-neutral-500 shrink-0">Folder: backups/archive/</span>
                        </div>

                        <div class="flex justify-end pt-2 border-t border-[#222]">
                            <button  data-on-click="Modal.closeModal" class="px-4 py-1.5 bg-neutral-200 hover:bg-white text-black text-xs font-bold rounded transition-colors">
                                Selesai
                            </button>
                        </div>
                    </div>
                `;

                Modal.show(modalHtml);
                await this.loadDbStats();
            } else {
                Toast.error(res.error || 'Gagal melakukan pemeliharaan database');
            }
        } catch (err) {
            Modal.closeModal();
            Toast.error('Terjadi kesalahan: ' + err.message);
        } finally {
            this._purging = false;
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
        }
    },
});
