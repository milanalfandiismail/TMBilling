const Laporan = {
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

    _buildBreakdownHtml(breakdownData) {
        if (!breakdownData || Object.keys(breakdownData).length === 0) return '';
        const entries = Object.entries(breakdownData);
        const tunaiEntry = entries.find(([m]) => m === 'Tunai');
        const nonTunaiEntries = entries.filter(([m]) => m !== 'Tunai').sort((a, b) => b[1].total - a[1].total);

        const sortedEntries = [];
        if (tunaiEntry) sortedEntries.push(tunaiEntry);
        sortedEntries.push(...nonTunaiEntries);

        if (sortedEntries.length === 0) return '';
        return `
            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2 py-1.5 px-2.5 sm:px-3 bg-[#080808] border border-[#1a1a1a] rounded-lg">
                <span class="text-[11px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400 font-bold uppercase tracking-wider mr-1">Metode:</span>
                ${sortedEntries.map(([method, d]) => {
                    const mLower = (method || '').toLowerCase();
                    const refund = d.refund || 0;
                    let colorClass = 'text-sky-400';
                    if (mLower === 'tunai') colorClass = 'text-amber-400';
                    else if (mLower === 'qris') colorClass = 'text-emerald-400';

                    return `
                        <div class="inline-flex flex-wrap items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded bg-[#111] border border-[#262626] text-[11px] sm:text-xs 2xl:text-sm font-mono min-w-0">
                            <span class="${colorClass} font-sans font-bold">${Utils.escapeHtml(method)}</span>
                            <span class="text-neutral-100 font-bold">${Utils.formatRupiah(d.gross != null ? d.gross : (d.total || 0))}</span>
                            <span class="text-neutral-500 text-[10px] sm:text-[11px] xl:text-xs">(${d.count})</span>
                            ${refund > 0 ? `<span class="text-[9px] sm:text-[10px] 2xl:text-xs text-neutral-500 font-sans">| Refund</span><span class="text-rose-400 font-bold whitespace-nowrap">${Utils.formatRupiah(refund)}</span><span class="text-neutral-500 text-[10px] sm:text-[11px] xl:text-xs">(${d.refund_count || 0})</span>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    render(data) {
        const area = document.getElementById('laporan-area');
        if (!area) return;

        if (!data || data.error) {
            area.innerHTML = '<div class="text-center py-6 text-neutral-500 text-xs lg:text-sm 2xl:text-base">Tidak ada data</div>';
            return;
        }

        let html = '';

        // Ringkasan cards untuk Billing saja
        html += `
            <div class="grid grid-cols-2 gap-2 mb-2 lg:mb-2 xl:mb-3">
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 sm:p-2.5 lg:p-1.5 xl:p-2.5 2xl:p-3 flex flex-col justify-between h-auto min-h-[2.8rem] sm:min-h-[3rem] lg:min-h-[3rem] xl:min-h-[3.25rem] 2xl:min-h-[3.5rem]">
                    <span class="text-[9px] sm:text-[10px] xl:text-[10px] 2xl:text-xs text-neutral-500 uppercase font-bold tracking-wider leading-tight">Total Pendapatan Billing</span>
                    <span class="text-xs sm:text-sm md:text-base xl:text-base 2xl:text-lg font-bold text-neutral-100 font-mono mt-0.5 truncate" title="${Utils.formatRupiah(data.total_pendapatan_billing || 0)}">${Utils.formatRupiah(data.total_pendapatan_billing || 0)}</span>
                </div>
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 sm:p-2.5 lg:p-1.5 xl:p-2.5 2xl:p-3 flex flex-col justify-between h-auto min-h-[2.8rem] sm:min-h-[3rem] lg:min-h-[3rem] xl:min-h-[3.25rem] 2xl:min-h-[3.5rem]">
                    <span class="text-[9px] sm:text-[10px] xl:text-[10px] 2xl:text-xs text-neutral-500 uppercase font-bold tracking-wider leading-tight">Total Refund</span>
                    <span class="text-xs sm:text-sm md:text-base xl:text-base 2xl:text-lg font-bold text-rose-400 font-mono mt-0.5 truncate" title="${Utils.formatRupiah(data.total_refund || 0)}">${Utils.formatRupiah(data.total_refund || 0)}</span>
                </div>
            </div>`;

        const transaksiList = data.history_struk || [];

        // Rincian per Metode Pembayaran (Semua data hari ini/filter)
        if (data.breakdown_metode && Object.keys(data.breakdown_metode).length > 0) {
            html += this._buildBreakdownHtml(data.breakdown_metode);
        } else if (transaksiList.length > 0) {
            const fallback = {};
            transaksiList.forEach(t => {
                const m = t.metode_pembayaran || 'Tunai';
                if (!fallback[m]) fallback[m] = { count: 0, total: 0 };
                fallback[m].count++;
                fallback[m].total += t.jumlah || 0;
            });
            html += this._buildBreakdownHtml(fallback);
        }

        // Table transaksi Billing
        html += `<h4 class="text-[11px] sm:text-xs xl:text-sm 2xl:text-base font-bold text-neutral-400 uppercase tracking-wider mb-1">Detail Pendapatan Billing</h4>`;
        if (transaksiList.length > 0) {
            html += `
                <!-- Mobile / Tablet Card View (<1024px) -->
                <div class="lg:hidden space-y-2 mb-2">
                    ${transaksiList.map(t => `
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 space-y-1.5">
                            <div class="flex items-center justify-between">
                                <div class="flex flex-col">
                                    <span class="font-mono font-bold text-neutral-200 text-xs">${Utils.escapeHtml(t.no_nota || '-')}</span>
                                    <span class="text-[10px] text-neutral-500 font-mono">${Utils.escapeHtml(t.waktu || '-')}</span>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <span class="px-2 py-0.5 rounded text-[9px] font-bold ${t.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'}">${Utils.escapeHtml(t.metode_pembayaran || 'Tunai')}</span>
                                    <span class="text-[9px] text-neutral-400 px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 font-mono">PC: ${Utils.escapeHtml(t.pc_kode || '-')}</span>
                                </div>
                            </div>
                            <div class="flex items-center justify-between pt-1 border-t border-[#1a1a1a]">
                                <div class="flex flex-col">
                                    <span class="font-semibold text-neutral-200 text-xs leading-tight break-words">${Utils.escapeHtml(t.nama_pelanggan || '-')}</span>
                                    <span class="text-[10px] text-neutral-400">${Utils.escapeHtml(t.paket_nama || '-')}</span>
                                </div>
                                <div class="text-right">
                                    <div class="font-mono font-bold text-neutral-100 text-xs">${Utils.formatRupiah(t.jumlah || 0)}</div>
                                </div>
                            </div>
                            <div class="flex items-center justify-between pt-1 border-t border-[#1a1a1a]">
                                <span class="text-[10px] text-neutral-400 font-medium">Kasir: <span class="text-neutral-300">${Utils.escapeHtml(t.kasir_nama || '-')}</span></span>
                                <button  data-on-click="Laporan.printStruk" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="px-2 py-0.5 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 text-[10px] font-bold rounded transition-colors inline-flex items-center gap-1">
                                    <span>Cetak</span>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <!-- Desktop Table View (≥1024px) -->
                <div class="hidden lg:block overflow-x-auto w-full border border-[#1c1c1c] rounded mb-2 lg:mb-2 xl:mb-3">
                    <table class="w-full text-xs xl:text-sm 2xl:text-base">
                        <thead class="bg-[#0c0c0c]">
                            <!-- Compact Laptop View Header (5 columns for lg & xl: 1024px - 1535px) -->
                            <tr class="hidden lg:table-row 2xl:hidden text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c]">
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-left font-bold">Nota & Waktu</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-left font-bold">Pelanggan & Paket</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-right font-bold">Jumlah & Pembayaran</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-left font-bold">PC & Kasir</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-right font-bold">Aksi</th>
                            </tr>
                            <!-- Wide Desktop View Header (9 columns for 2xl: ≥1536px) -->
                            <tr class="hidden 2xl:table-row text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c]">
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Waktu</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Nota</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Pelanggan</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Paket</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-right font-bold">Jumlah</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">PC</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Kasir</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-left font-bold">Metode</th>
                                <th class="px-3 xl:px-4 2xl:px-5 py-1 lg:py-1 xl:py-1.5 text-center font-bold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">
                            ${transaksiList.map(t => `
                                <tr class="hover:bg-[#0c0c0c] transition-colors">
                                    <!-- Compact Cells (5 items for lg & xl) -->
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden">
                                        <div class="flex flex-col text-left">
                                            <span class="font-mono font-bold text-neutral-200 text-xs xl:text-sm whitespace-nowrap">${Utils.escapeHtml(t.no_nota || '-')}</span>
                                            <span class="text-[9px] xl:text-[10px] text-neutral-500 font-mono mt-0.5 whitespace-nowrap">${Utils.escapeHtml(t.waktu || '-')}</span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden">
                                        <div class="flex flex-col text-left">
                                            <span class="font-semibold text-neutral-200 text-xs xl:text-sm leading-tight break-words">${Utils.escapeHtml(t.nama_pelanggan || '-')}</span>
                                            <span class="text-[9px] xl:text-[10px] text-neutral-400 mt-0.5 leading-tight break-words">${Utils.escapeHtml(t.paket_nama || '-')}</span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden text-right">
                                        <div class="flex flex-col text-right">
                                            <span class="font-mono font-bold text-neutral-200 text-xs xl:text-sm whitespace-nowrap">${Utils.formatRupiah(t.jumlah || 0)}</span>
                                            <div class="mt-0.5">
                                                <span class="px-1.5 py-0.2 rounded text-[9px] xl:text-[10px] font-bold ${t.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'} whitespace-nowrap">${Utils.escapeHtml(t.metode_pembayaran || 'Tunai')}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden">
                                        <div class="flex flex-col items-start gap-0.5">
                                            <span class="font-mono text-neutral-300 text-xs xl:text-sm whitespace-nowrap">PC: ${Utils.escapeHtml(t.pc_kode || '-')}</span>
                                            <span class="text-[9px] xl:text-[10px] text-neutral-400 whitespace-nowrap">Kasir: ${Utils.escapeHtml(t.kasir_nama || '-')}</span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden text-right">
                                        <button  data-on-click="Laporan.printStruk" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="px-2 py-0.5 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 text-[10px] xl:text-xs font-bold rounded transition-colors inline-flex items-center gap-1">
                                            <span>Cetak</span>
                                        </button>
                                    </td>

                                    <!-- Separated Wide Desktop Cells (9 columns for 2xl: ≥1536px) -->
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-neutral-400 font-mono text-xs xl:text-sm 2xl:text-base whitespace-nowrap">
                                        ${Utils.escapeHtml(t.waktu || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 font-mono font-bold text-neutral-200 text-xs xl:text-sm 2xl:text-base whitespace-nowrap">
                                        ${Utils.escapeHtml(t.no_nota || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 font-semibold text-neutral-200 text-xs xl:text-sm 2xl:text-base leading-tight break-words">
                                        ${Utils.escapeHtml(t.nama_pelanggan || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-neutral-400 text-xs xl:text-sm 2xl:text-base leading-tight break-words">
                                        ${Utils.escapeHtml(t.paket_nama || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-right font-mono font-bold text-neutral-200 text-xs xl:text-sm 2xl:text-base whitespace-nowrap">
                                        ${Utils.formatRupiah(t.jumlah || 0)}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-neutral-400 font-mono text-xs xl:text-sm 2xl:text-base whitespace-nowrap">
                                        ${Utils.escapeHtml(t.pc_kode || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-neutral-300 font-medium text-xs xl:text-sm 2xl:text-base whitespace-nowrap">
                                        ${Utils.escapeHtml(t.kasir_nama || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 whitespace-nowrap">
                                        <span class="px-2.5 py-0.5 rounded text-[9px] xl:text-[10px] 2xl:text-xs font-bold ${t.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'}">${Utils.escapeHtml(t.metode_pembayaran || 'Tunai')}</span>
                                    </td>
                                    <td class="hidden 2xl:table-cell px-3 xl:px-4 2xl:px-5 py-1 xl:py-1.5 text-center whitespace-nowrap">
                                        <button  data-on-click="Laporan.printStruk" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="px-2 py-0.5 2xl:px-3 2xl:py-1 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 text-[10px] xl:text-xs 2xl:text-sm font-bold rounded transition-colors inline-flex items-center gap-1">
                                            <span>Cetak</span>
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>`;

            const totalItems = data.total || (data.history_struk ? data.history_struk.length : 0);
            const totalPages = data.pages || 1;
            const startIdx = totalItems > 0 ? (this.currentPage - 1) * this.perPage + 1 : 0;
            const endIdx = Math.min(this.currentPage * this.perPage, totalItems);

            html += `
                <div class="flex flex-col sm:flex-row items-center justify-between gap-2 mt-2 pt-2 border-t border-[#1c1c1c] text-xs">
                    <div class="text-[11px] sm:text-xs text-neutral-400 font-mono">
                        ${totalItems > 0 ? `Menampilkan <span class="text-neutral-200 font-bold">${startIdx}</span> - <span class="text-neutral-200 font-bold">${endIdx}</span> dari <span class="text-neutral-200 font-bold">${totalItems}</span> transaksi` : 'Menampilkan 0 transaksi'}
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button  data-on-click="Laporan.loadByDate" data-on-click-args='${JSON.stringify([this.currentDate, this.currentKasirId, this.currentPage - 1, this.currentMetodePembayaran || ""]).split("'").join("&#39;")}' 
                            class="px-2.5 py-1 bg-[#121212] hover:bg-[#1a1a1a] border border-[#222] text-neutral-300 text-xs font-bold rounded transition-colors ${this.currentPage <= 1 ? 'opacity-30 cursor-not-allowed' : ''}" 
                            ${this.currentPage <= 1 ? 'disabled' : ''}>&larr; Prev</button>
                        <span class="px-2.5 py-1 text-xs text-neutral-300 font-mono bg-[#080808] border border-[#1c1c1c] rounded">
                            Hal. <strong class="text-neutral-100">${this.currentPage}</strong> / ${totalPages}
                        </span>
                        <button  data-on-click="Laporan.loadByDate" data-on-click-args='${JSON.stringify([this.currentDate, this.currentKasirId, this.currentPage + 1, this.currentMetodePembayaran || ""]).split("'").join("&#39;")}' 
                            class="px-2.5 py-1 bg-[#121212] hover:bg-[#1a1a1a] border border-[#222] text-neutral-300 text-xs font-bold rounded transition-colors ${this.currentPage >= totalPages ? 'opacity-30 cursor-not-allowed' : ''}" 
                            ${this.currentPage >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
                    </div>
                </div>`;
        } else {
            html += '<div class="text-center py-6 text-neutral-500 text-xs lg:text-sm 2xl:text-base mb-2">Tidak ada transaksi billing di tanggal ini</div>';
        }

        area.innerHTML = html;
    },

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
