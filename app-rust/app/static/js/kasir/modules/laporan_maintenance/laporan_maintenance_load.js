// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.load = {
    async init() {
        await this.loadTanggalList();
        if (typeof Maintenance !== 'undefined' && (!Maintenance.pcs || Maintenance.pcs.length === 0)) {
            Maintenance.loadPCs();
        }
        await this.loadReport();
    },
    async loadTanggalList() {
        const select = document.getElementById('maint-report-tanggal-select');
        if (!select) return;

        try {
            const data = await API.report.tanggalList();
            const tanggalList = data.tanggal || [];

            select.innerHTML = '<option value="">Semua Tanggal</option>';
            tanggalList.forEach(tgl => {
                select.innerHTML += `<option value="${Utils.escapeHtml(tgl)}">${Utils.escapeHtml(tgl)}</option>`;
            });
        } catch (err) {
            console.error('Gagal memuat list tanggal laporan maintenance:', err);
        }
    },
    refreshLive() {
        if (typeof App !== 'undefined' && !['maintenance', 'laporan_maintenance'].includes(App.currentTab)) return;
        if (typeof App !== 'undefined' && App.currentTab === 'laporan_maintenance') {
            return this.loadReport(true);
        }
        const subTab = document.getElementById('maintenance-tab-report');
        if (subTab && subTab.classList.contains('hidden')) return;
        return this.loadReport(true);
    },
    async loadReport(isSilent = false) {
        const tbody = document.getElementById('report-maint-tbody');
        if (tbody && !isSilent && (!this.reportData) && typeof Skeleton !== 'undefined') {
            tbody.innerHTML = Skeleton.tableRows(5, 3);
        }

        try {
            const tanggal = document.getElementById('maint-report-tanggal-select')?.value || '';
            const kategori = document.getElementById('maint-report-kategori')?.value || '';
            const pcId = document.getElementById('maint-report-pc-val')?.value || '';

            let url = '/api/v1/kasir/maintenance/report?';
            if (tanggal) url += `&tanggal=${tanggal}`;
            if (kategori) url += `&kategori=${kategori}`;
            if (pcId) url += `&pc_id=${pcId}`;
            url += `&page=${this.currentPage || 1}`;

            const res = await API.request(url);
            if (res && res.success) {
                const report = res.report || {};
                const newFingerprint = JSON.stringify({
                    page: this.currentPage,
                    tanggal,
                    kategori,
                    pcId,
                    total_biaya: report.total_biaya,
                    total_kasus: report.total_kasus,
                    list: (report.list_tiket || []).map(t => ({ id: t.id, biaya: t.biaya }))
                });

                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }
                this._lastFingerprint = newFingerprint;

                this.reportData = report;
                this.renderReport();
            }
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat laporan perawatan.');
            }
        }
    },
    };
})();
