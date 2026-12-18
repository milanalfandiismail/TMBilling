(function () {
    window.__TM_LaporanMenu = window.__TM_LaporanMenu || {};
    window.__TM_LaporanMenu.state = {
    getAdaptivePerPage() {
        const width = window.innerWidth;
        if (width >= 1536) return 8;
        if (width >= 1280) return 7;
        if (width >= 1024) return 6;
        if (width >= 768) return 5;
        return 4;
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        const handleResize = () => {
            if (typeof App !== 'undefined' && App.currentTab !== 'laporan_menu') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.itemsPerPage) {
                this.itemsPerPage = newPerPage;
                this.currentPage = 1;
                this.fetchData();
            }
        };
        window.addEventListener('resize', (typeof Utils !== 'undefined' && Utils.debounce) ? Utils.debounce(handleResize, 200) : handleResize);
    },

    resetFilters() {
        this.currentDate = '';
        this.currentPage = 1;
        this.currentKasirId = '';
        this.currentMetodePembayaran = '';
        this.allData = null;
        const tglSelect = document.getElementById('laporan-menu-tanggal-select');
        if (tglSelect) tglSelect.innerHTML = '<option value="">Semua Tanggal</option>';
        const kasirSelect = document.getElementById('laporan-menu-kasir-select');
        if (kasirSelect) kasirSelect.innerHTML = '<option value="">Semua Kasir</option>';
        const metodeSelect = document.getElementById('laporan-menu-metode-pembayaran-select');
        if (metodeSelect) metodeSelect.innerHTML = '<option value="">Semua Metode</option>';
    },

    setPage(page) {
        this.currentPage = page;
        this.fetchData();
    },

    filter() {
        const tanggal = document.getElementById('laporan-menu-tanggal-select').value;
        const kasirId = document.getElementById('laporan-menu-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-menu-metode-pembayaran-select')?.value || '';
        this.loadByDate(tanggal, kasirId, metodePembayaran);
    },
    };
})();
