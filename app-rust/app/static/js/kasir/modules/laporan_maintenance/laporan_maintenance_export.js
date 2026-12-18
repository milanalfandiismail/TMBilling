// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.exportReport = {
    exportReport() {
        const tanggal = document.getElementById('maint-report-tanggal-select')?.value || '';
        const kategori = document.getElementById('maint-report-kategori')?.value || '';
        const pcId = document.getElementById('maint-report-pc-val')?.value || '';

        let url = '/api/v1/kasir/maintenance/export?';
        if (tanggal) url += `&tanggal=${tanggal}`;
        if (kategori) url += `&kategori=${kategori}`;
        if (pcId) url += `&pc_id=${pcId}`;

        window.open(url, '_blank');
    },
    };
})();
