// app/static/js/kasir/modules/settings/settings_backup_db_stats.js
(function () {
    const parts = window.__TM_SettingsBackupDbParts = window.__TM_SettingsBackupDbParts || {};
    parts.stats = {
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
    };
})();
