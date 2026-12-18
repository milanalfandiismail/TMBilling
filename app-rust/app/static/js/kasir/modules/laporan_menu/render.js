(function () {
    window.__TM_LaporanMenu = window.__TM_LaporanMenu || {};
    window.__TM_LaporanMenu.render = {
    render() {
        const table = window.__TM_LaporanMenu.table;
        const area = document.getElementById('laporan-menu-area');
        if (!area) return;

        const data = this.allData;
        if (!data || data.error) {
            area.innerHTML = '<div class="text-center py-6 text-neutral-500 text-xs lg:text-sm 2xl:text-base">Tidak ada data</div>';
            return;
        }

        let html = '';

        // Ringkasan card khusus Kantin
        html += `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2 lg:mb-2 xl:mb-3">
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 lg:p-1.5 xl:p-2.5 2xl:p-3 flex flex-col justify-between min-h-[2.8rem] lg:min-h-[3rem] 2xl:min-h-[3.5rem]">
                    <span class="text-[9px] xl:text-[10px] 2xl:text-xs text-neutral-500 uppercase font-bold tracking-wider leading-tight">Total Pendapatan Kantin & F&B</span>
                    <span class="text-base sm:text-lg xl:text-xl 2xl:text-2xl font-bold text-green-400 font-mono mt-0.5 truncate" title="${Utils.formatRupiah(data.total_pendapatan_menu || 0)}">${Utils.formatRupiah(data.total_pendapatan_menu || 0)}</span>
                </div>
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 lg:p-1.5 xl:p-2.5 2xl:p-3 flex flex-col justify-between min-h-[2.8rem] lg:min-h-[3rem] 2xl:min-h-[3.5rem]">
                    <span class="text-[9px] xl:text-[10px] 2xl:text-xs text-neutral-500 uppercase font-bold tracking-wider leading-tight">Total Transaksi Nota</span>
                    <span class="text-base sm:text-lg xl:text-xl 2xl:text-2xl font-bold text-neutral-100 font-mono mt-0.5 truncate">${data.total || 0}</span>
                </div>
            </div>`;

        // Table transaksi Kantin / POS F&B
        const menuList = data.history_menu || [];
        const totalPages = data.pages || 1;

        // Rincian per Metode Pembayaran (Semua data hari ini/filter)
        if (data.breakdown_metode && Object.keys(data.breakdown_metode).length > 0) {
            html += this._buildBreakdownHtml(data.breakdown_metode);
        } else if (menuList.length > 0) {
            const fallback = {};
            menuList.forEach(t => {
                const m = t.metode_pembayaran || 'Tunai';
                if (!fallback[m]) fallback[m] = { count: 0, total: 0 };
                fallback[m].count++;
                fallback[m].total += t.total_harga || 0;
            });
            html += this._buildBreakdownHtml(fallback);
        }

        const getPemesananLabel = (pcKode) => {
            if (!pcKode || pcKode === 'Bungkus' || pcKode === 'Take Away') return 'Take Away';
            if (pcKode === 'Tempat' || pcKode === 'Dine In') return 'Makan di Tempat';
            return `PC: ${Utils.escapeHtml(pcKode)}`;
        };

        html += `<h4 class="text-[11px] sm:text-xs xl:text-sm 2xl:text-base font-bold text-neutral-400 uppercase tracking-wider mb-1">Detail Penjualan Kantin / F&B</h4>`;

        if (menuList.length > 0) {
            html += table.detailTable(menuList, getPemesananLabel, this);

            const totalItems = data.total || menuList.length;
            const startIdx = totalItems > 0 ? (this.currentPage - 1) * this.itemsPerPage + 1 : 0;
            const endIdx = Math.min(this.currentPage * this.itemsPerPage, totalItems);

            html += `
                <div class="flex flex-col sm:flex-row items-center justify-between gap-2 mt-2 pt-2 border-t border-[#1c1c1c] text-xs">
                    <div class="text-[11px] sm:text-xs text-neutral-400 font-mono">
                        ${totalItems > 0 ? `Menampilkan <span class="text-neutral-200 font-bold">${startIdx}</span> - <span class="text-neutral-200 font-bold">${endIdx}</span> dari <span class="text-neutral-200 font-bold">${totalItems}</span> transaksi` : 'Menampilkan 0 transaksi'}
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button  data-on-click="LaporanMenu.setPage" data-on-click-args='${JSON.stringify([this.currentPage - 1]).split("'").join("&#39;")}' 
                            class="px-2.5 py-1 bg-[#121212] hover:bg-[#1a1a1a] border border-[#222] text-neutral-300 text-xs font-bold rounded transition-colors ${this.currentPage <= 1 ? 'opacity-30 cursor-not-allowed' : ''}" 
                            ${this.currentPage <= 1 ? 'disabled' : ''}>&larr; Prev</button>
                        <span class="px-2.5 py-1 text-xs text-neutral-300 font-mono bg-[#080808] border border-[#1c1c1c] rounded">
                            Hal. <strong class="text-neutral-100">${this.currentPage}</strong> / ${totalPages}
                        </span>
                        <button  data-on-click="LaporanMenu.setPage" data-on-click-args='${JSON.stringify([this.currentPage + 1]).split("'").join("&#39;")}' 
                            class="px-2.5 py-1 bg-[#121212] hover:bg-[#1a1a1a] border border-[#222] text-neutral-300 text-xs font-bold rounded transition-colors ${this.currentPage >= totalPages ? 'opacity-30 cursor-not-allowed' : ''}" 
                            ${this.currentPage >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
                    </div>
                </div>`;
        } else {
            html += '<div class="text-center py-6 text-neutral-500 text-xs lg:text-sm 2xl:text-base">Tidak ada transaksi F&B pada tanggal ini</div>';
        }

        area.innerHTML = html;
    },
    };
})();
