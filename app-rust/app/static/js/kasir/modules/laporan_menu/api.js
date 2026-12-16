(function () {
    window.__TM_LaporanMenu = window.__TM_LaporanMenu || {};
    window.__TM_LaporanMenu.api = {
    async load() {
        await this.loadKasirList();
        await this.loadTanggalList();
        await this.loadMetodePembayaranList();
    },

    async loadMetodePembayaranList() {
        const select = document.getElementById('laporan-menu-metode-pembayaran-select');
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
        const select = document.getElementById('laporan-menu-kasir-select');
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
            console.error('Gagal memuat kasir untuk laporan menu:', err);
        }
    },

    async loadTanggalList() {
        const select = document.getElementById('laporan-menu-tanggal-select');
        const area = document.getElementById('laporan-menu-area');
        if (!select || !area) return;

        try {
            const data = await API.report.tanggalList();
            const tanggalList = data.tanggal || [];

            if (tanggalList.length === 0) {
                select.innerHTML = '<option value="">Semua Tanggal</option>';
                area.innerHTML = `
                    <div class="flex flex-col items-center justify-center py-16 text-neutral-500 bg-[#0c0c0c] border border-dashed border-[#1c1c1c] rounded">
                        <svg class="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z"></path></svg>
                        <p class="text-xs lg:text-sm xl:text-base 2xl:text-lg font-bold uppercase tracking-wider text-neutral-300">Belum Ada Laporan</p>
                        <p class="text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1">Belum ada transaksi</p>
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
            area.innerHTML = '<div class="text-center py-10 text-red-400 text-xs lg:text-sm 2xl:text-base">Gagal memuat daftar tanggal laporan menu</div>';
        }
    },

    async loadByDate(tanggal = '', kasirId = '', metodePembayaran = '') {
        this.currentDate = tanggal || '';
        this.currentKasirId = kasirId;
        this.currentMetodePembayaran = metodePembayaran;
        this.currentPage = 1;
        
        await this.fetchData();
    },

    refreshLive() {
        if (typeof App !== 'undefined' && !['laporan_menu', 'laporan-menu'].includes(App.currentTab)) return;
        return this.fetchData(true);
    },

    async fetchData(isSilent = false) {
        this._initResizeListener();
        this.itemsPerPage = this.getAdaptivePerPage();
        const area = document.getElementById('laporan-menu-area');
        if (!area) return;

        if (!isSilent && (!this.allData) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.laporanMenu(this.itemsPerPage);
        }

        try {
            const data = await API.report.kantinByTanggal(this.currentDate, this.currentKasirId, this.currentPage, this.itemsPerPage, this.currentMetodePembayaran);
            
            const newFingerprint = JSON.stringify({
                date: this.currentDate,
                kasir: this.currentKasirId,
                page: this.currentPage,
                metode: this.currentMetodePembayaran,
                total: data.total_pendapatan_menu,
                items: (data.history_menu || []).map(m => m.id || m.no_nota)
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this.allData = data;

            this.render();
        } catch (err) {
            if (!isSilent) {
                area.innerHTML = '<div class="text-center py-6 text-red-400 text-xs lg:text-sm 2xl:text-base">Gagal memuat data laporan menu</div>';
            }
        }
    },

    async printStruk(tmId) {
        try {
            const res = await API.report.strukMenu(tmId);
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
        const tanggal = document.getElementById('laporan-menu-tanggal-select').value || '';
        const kasirId = document.getElementById('laporan-menu-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-menu-metode-pembayaran-select')?.value || '';
        window.location.href = `/api/v1/kasir/report/export/kantin?tanggal=${tanggal}&kasir_id=${kasirId}&metode_pembayaran=${metodePembayaran}`;
    },

    exportCSV() {
        const tanggal = document.getElementById('laporan-menu-tanggal-select').value || '';
        const kasirId = document.getElementById('laporan-menu-kasir-select').value;
        const metodePembayaran = document.getElementById('laporan-menu-metode-pembayaran-select')?.value || '';
        window.location.href = `/api/v1/kasir/report/export/kantin-csv?tanggal=${tanggal}&kasir_id=${kasirId}&metode_pembayaran=${metodePembayaran}`;
    }
    };
})();
