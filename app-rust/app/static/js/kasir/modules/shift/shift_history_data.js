(function () {
    const ns = window.__TM_ShiftHistory || (window.__TM_ShiftHistory = {});
    ns.historyData = {
    refreshHistoryLive() {
        if (typeof App !== 'undefined' && !['shift', 'shift_history', 'user_logs'].includes(App.currentTab)) return;
        if (typeof App !== 'undefined' && App.currentTab === 'shift_history') {
            return this.loadHistory({}, true);
        }
        if (typeof App !== 'undefined' && App.currentTab === 'user_logs') {
            return this.loadUserLogs({}, true);
        }
        const historyTab = document.getElementById('shift-tab-history');
        const userLogsTab = document.getElementById('shift-tab-user-logs');
        if (historyTab && !historyTab.classList.contains('hidden')) {
            return this.loadHistory({}, true);
        }
        if (userLogsTab && !userLogsTab.classList.contains('hidden')) {
            return this.loadUserLogs({}, true);
        }
    },

    async loadHistory(params = {}, isSilent = false) {
        const container = document.getElementById('shift-history-rows');
        if (!container) return;

        if (!isSilent) {
            this.historyCurrentPage = 1;
        }

        if (!isSilent && (!this._lastShifts || this._lastShifts.length === 0) && typeof Skeleton !== 'undefined') {
            container.innerHTML = Skeleton.tableRows(5, 9);
        }

        try {
            const tanggalMulai = document.getElementById('filter-shift-mulai')?.value || params.tanggal_mulai || '';
            const tanggalSelesai = document.getElementById('filter-shift-selesai')?.value || params.tanggal_selesai || '';
            const kasirId = document.getElementById('filter-shift-kasir')?.value || params.kasir_id || '';

            const res = await API.shift.history({
                tanggal_mulai: tanggalMulai,
                tanggal_selesai: tanggalSelesai,
                kasir_id: kasirId,
                limit: 100
            });

            if (!res.success) throw new Error(res.error || 'Gagal memuat riwayat');

            const shifts = res.shifts?.data || [];
            const newFingerprint = JSON.stringify({
                mulai: tanggalMulai,
                selesai: tanggalSelesai,
                kasir: kasirId,
                shifts: shifts.map(s => ({ id: s.id, waktu_selesai: s.waktu_selesai, selisih: s.selisih }))
            });

            if (isSilent && this._lastHistoryFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastHistoryFingerprint = newFingerprint;
            this._lastShifts = shifts;

            this.renderHistoryTable();
        } catch (err) {
            container.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center py-6 text-red-400 text-xs">
                        Error memuat riwayat: ${Utils.escapeHtml(err.message)}
                    </td>
                </tr>
            `;
            this.renderHistoryPagination(0);
        }
    },

    async viewShiftDetail(shiftId) {
        try {
            const res = await API.shift.getSummary(shiftId);
            if (!res.success || !res.summary) {
                throw new Error(res.error || 'Gagal memuat ringkasan shift');
            }
            this.showHasilShift(res.summary);
        } catch (err) {
            Toast.error('Gagal membuka rekap shift: ' + err.message);
        }
    },
    };
})();
