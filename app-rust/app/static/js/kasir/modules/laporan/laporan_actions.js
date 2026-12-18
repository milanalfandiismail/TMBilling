// app/static/js/kasir/modules/laporan/laporan_actions.js
(function () {
    window.__TM_LaporanParts = window.__TM_LaporanParts || {};
    window.__TM_LaporanParts.actions = {
    filter() {
        const tanggal = document.getElementById('laporan-tanggal-select').value;
        const kasirId = document.getElementById('laporan-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-metode-pembayaran-select')?.value || '';
        this.loadByDate(tanggal, kasirId, 1, metodePembayaran);
    },

    async printStruk(tId) {
        try {
            const res = await API.request(`/api/v1/kasir/report/struk/${tId}`);
            if (res) {
                StrukPreview.currentData = res;
                StrukPreview.printPreview();
            } else {
                Toast.error("Data struk tidak ditemukan");
            }
        } catch (err) {
            Toast.error("Gagal memuat struk: error koneksi");
        }
    },

    exportPDF() {
        const tanggal = document.getElementById('laporan-tanggal-select').value || '';
        const kasirId = document.getElementById('laporan-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-metode-pembayaran-select')?.value || '';
        window.location.href = `/api/v1/kasir/report/export/billing?tanggal=${encodeURIComponent(tanggal)}&kasir_id=${encodeURIComponent(kasirId)}&metode_pembayaran=${encodeURIComponent(metodePembayaran)}`;
    },

    exportCSV() {
        const tanggal = document.getElementById('laporan-tanggal-select').value || '';
        const kasirId = document.getElementById('laporan-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-metode-pembayaran-select')?.value || '';
        window.location.href = `/api/v1/kasir/report/export/billing-csv?tanggal=${encodeURIComponent(tanggal)}&kasir_id=${encodeURIComponent(kasirId)}&metode_pembayaran=${encodeURIComponent(metodePembayaran)}`;
    },

    exportPnLPDF() {
        const tanggal = document.getElementById('laporan-tanggal-select').value || '';
        window.location.href = `/api/v1/kasir/report/export/pnl?tanggal=${encodeURIComponent(tanggal)}`;
    }
    };
})();
