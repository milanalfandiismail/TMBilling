// app/static/js/kasir/modules/laporan/laporan_data.js
(function () {
    window.__TM_LaporanParts = window.__TM_LaporanParts || {};
    window.__TM_LaporanParts.data = {
    currentDate: null,
    currentPage: 1,
    perPage: 10,
    currentKasirId: '',
    currentMetodePembayaran: '',
    _hasResizeListener: false,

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
            if (typeof App !== 'undefined' && App.currentTab !== 'laporan') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.loadByDate(this.currentDate, this.currentKasirId, 1, this.currentMetodePembayaran);
            }
        };
        window.addEventListener('resize', (typeof Utils !== 'undefined' && Utils.debounce) ? Utils.debounce(handleResize, 200) : handleResize);
    },

    resetFilters() {
        this.currentDate = '';
        this.currentPage = 1;
        this.currentKasirId = '';
        this.currentMetodePembayaran = '';
        const tglSelect = document.getElementById('laporan-tanggal-select');
        if (tglSelect) tglSelect.innerHTML = '<option value="">Semua Tanggal</option>';
        const kasirSelect = document.getElementById('laporan-kasir-select');
        if (kasirSelect) kasirSelect.innerHTML = '<option value="">Semua Kasir</option>';
        const metodeSelect = document.getElementById('laporan-metode-pembayaran-select');
        if (metodeSelect) metodeSelect.innerHTML = '<option value="">Semua Metode</option>';
    },

    async load() {
        await this.loadKasirList();
        await this.loadTanggalList();
        await this.loadMetodePembayaranList();
    },

    async loadMetodePembayaranList() {
        const select = document.getElementById('laporan-metode-pembayaran-select');
        if (!select) return;

        let paymentMethods = ["Tunai", "QRIS", "Transfer Bank"];
        try {
            const settingsData = await API.settings.getAll();
            if (settingsData && settingsData.success && settingsData.settings.payment_methods) {
                paymentMethods = settingsData.settings.payment_methods.split(',').map(s => s.trim());
            }
        } catch (e) {
            console.error("Gagal memuat metode pembayaran:", e);
        }

        select.innerHTML = '<option value="">Semua Metode</option>';
        paymentMethods.forEach(m => {
            select.innerHTML += `<option value="${Utils.escapeHtml(m)}">${Utils.escapeHtml(m)}</option>`;
        });
    },

    async loadKasirList() {
        const select = document.getElementById('laporan-kasir-select');
        if (!select) return;

        try {
            const data = await API.report.kasirList();
            const kasirList = data.kasir || [];

            if (window.App && App.user && App.user.role === 'kasir') {
                select.classList.add('hidden');
                select.innerHTML = `<option value="${Utils.escapeHtml(App.user.id)}">${Utils.escapeHtml(App.user.nama_lengkap || App.user.username)}</option>`;
                select.value = App.user.id;
                return;
            }

            select.classList.remove('hidden');
            select.innerHTML = '<option value="">Semua Kasir</option>';
            kasirList.forEach(k => {
                select.innerHTML += `<option value="${Utils.escapeHtml(k.id)}">${Utils.escapeHtml(k.nama)}</option>`;
            });
        } catch (err) {
            console.error('Gagal memuat kasir', err);
        }
    },

    async loadTanggalList() {
        const select = document.getElementById('laporan-tanggal-select');
        const area = document.getElementById('laporan-area');
        if (!select || !area) return;

        try {
            const data = await API.report.tanggalList();
            const tanggalList = data.tanggal || [];

            if (tanggalList.length === 0) {
                select.innerHTML = '<option value="">Semua Tanggal</option>';
                area.innerHTML = `
                    <div class="flex flex-col items-center justify-center py-16 text-neutral-500 bg-[#0c0c0c] border border-dashed border-[#1c1c1c] rounded">
                        <svg class="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z"></path></svg>
                        <p class="text-xs lg:text-base font-bold uppercase tracking-wider text-neutral-300">Belum Ada Laporan</p>
                        <p class="text-[10px] lg:text-base text-neutral-500 mt-1">Belum ada transaksi</p>
                    </div>`;
                return;
            }

            select.innerHTML = '<option value="">Semua Tanggal</option>';
            tanggalList.forEach(tgl => {
                select.innerHTML += `<option value="${Utils.escapeHtml(tgl)}">${Utils.escapeHtml(tgl)}</option>`;
            });

            const firstDate = tanggalList[0];
            select.value = firstDate;
            await this.loadByDate(firstDate);
        } catch (err) {
            const area = document.getElementById('laporan-area');
            if (area) area.innerHTML = '<div class="text-center py-10 text-red-400 text-xs lg:text-base">Gagal memuat laporan</div>';
        }
    },

    _lastFingerprint: null,

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'laporan') return;
        return this.loadByDate(this.currentDate, this.currentKasirId, this.currentPage, this.currentMetodePembayaran, true);
    },

    async loadByDate(tanggal = '', kasirId = '', page = 1, metodePembayaran = '', isSilent = false) {
        this._initResizeListener();
        this.perPage = this.getAdaptivePerPage();
        this.currentDate = tanggal || '';
        this.currentKasirId = kasirId;
        this.currentMetodePembayaran = metodePembayaran;
        this.currentPage = page;
        
        const area = document.getElementById('laporan-area');
        if (!area) return;

        if (!isSilent && (!this._lastData) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.laporanBilling(this.perPage);
        }

        try {
            const data = await API.report.byTanggal(this.currentDate, kasirId, page, this.perPage, metodePembayaran);
            
            const newFingerprint = JSON.stringify({
                date: this.currentDate,
                kasir: kasirId,
                page,
                metode: metodePembayaran,
                total: data.total_pendapatan_billing,
                history: (data.history || []).map(h => h.id || h.no_nota)
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._lastData = data;

            this.render(data);
        } catch (err) {
            if (!isSilent) {
                area.innerHTML = '<div class="text-center py-6 text-red-400 text-xs lg:text-sm">Gagal memuat laporan</div>';
            }
        }
    },
    };
})();
