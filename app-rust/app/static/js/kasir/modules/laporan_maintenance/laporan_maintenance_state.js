// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.state = {
    reportData: null,
    pcs: [],
    currentPage: 1,
    perPage: 5,
    totalPages: 1,
    _lastFingerprint: null,
    resetState() {
        this.reportData = null;
        this.pcs = [];
        this.currentPage = 1;
        this.totalPages = 1;
    },
    escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    };
})();
