// app/static/js/kasir/modules/settings/settings_backup_db_files.js
(function () {
    const parts = window.__TM_SettingsBackupDbParts = window.__TM_SettingsBackupDbParts || {};
    parts.files = {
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
    };
})();
