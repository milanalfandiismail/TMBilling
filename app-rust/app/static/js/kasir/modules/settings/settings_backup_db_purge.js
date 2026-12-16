// app/static/js/kasir/modules/settings/settings_backup_db_purge.js
(function () {
    const parts = window.__TM_SettingsBackupDbParts = window.__TM_SettingsBackupDbParts || {};
    parts.purge = {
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
    };
})();
