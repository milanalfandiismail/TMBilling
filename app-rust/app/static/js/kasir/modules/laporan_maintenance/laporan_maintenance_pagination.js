// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.pagination = {
    renderPagination(totalItems) {
        const pageInfo = document.getElementById('maint-report-page-info');
        const prevBtn = document.getElementById('maint-report-prev-btn');
        const nextBtn = document.getElementById('maint-report-next-btn');
        const paginationContainer = document.getElementById('maint-report-pagination');

        if (!paginationContainer) return;

        if (!totalItems || totalItems === 0) {
            paginationContainer.classList.add('hidden');
            return;
        }

        paginationContainer.classList.remove('hidden');

        if (pageInfo) {
            pageInfo.innerText = `Halaman ${this.currentPage} dari ${this.totalPages} (${totalItems} total riwayat)`;
        }

        if (prevBtn) {
            prevBtn.disabled = this.currentPage <= 1;
        }
        if (nextBtn) {
            nextBtn.disabled = this.currentPage >= this.totalPages;
        }
    },
    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadReport();
        }
    },
    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadReport();
        }
    },
    filter() {
        this.currentPage = 1;
        this.loadReport();
    },
    };
})();
