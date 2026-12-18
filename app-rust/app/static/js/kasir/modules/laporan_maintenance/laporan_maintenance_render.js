// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.render = {
    renderReport() {
        if (!this.reportData) return;

        // Render Cards
        const formatRupiah = (num) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num || 0);

        const elBiaya = document.getElementById('report-maint-biaya');
        const elKasus = document.getElementById('report-maint-kasus');
        const elRata = document.getElementById('report-maint-rata');

        if (elBiaya) elBiaya.innerText = formatRupiah(this.reportData.total_biaya);
        if (elKasus) elKasus.innerText = this.reportData.total_kasus;
        if (elRata) elRata.innerText = formatRupiah(this.reportData.rata_rata_biaya);

        // Render Breakdown
        const breakdown = this.reportData.breakdown_kategori || {};
        const elHardware = document.getElementById('report-breakdown-hardware');
        const elSoftware = document.getElementById('report-breakdown-software');
        const elJaringan = document.getElementById('report-breakdown-jaringan');
        const elLainnya = document.getElementById('report-breakdown-lainnya');

        if (elHardware) elHardware.innerText = `${breakdown.HARDWARE || 0} kasus`;
        if (elSoftware) elSoftware.innerText = `${breakdown.SOFTWARE || 0} kasus`;
        if (elJaringan) elJaringan.innerText = `${breakdown.JARINGAN || 0} kasus`;
        if (elLainnya) elLainnya.innerText = `${breakdown.LAINNYA || 0} kasus`;

        // Render Tbody with 5-item Pagination
        const tbody = document.getElementById('report-maint-tbody');
        if (!tbody) return;

        const listTiket = this.reportData.list_tiket || [];
        const pagination = this.reportData.pagination || {};
        this.currentTickets = listTiket;
        this.totalPages = pagination.pages || 1;
        this.totalItems = pagination.total || 0;
        this.currentPage = Math.max(1, Math.min(this.currentPage, this.totalPages));

        if (this.totalItems === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="py-4 text-center text-neutral-500 text-xs lg:text-[10px] xl:text-[11px] 2xl:text-sm">Belum ada riwayat perbaikan pada periode ini.</td>
                </tr>
            `;
            this.renderPagination(0);
            return;
        }

        const pageTickets = listTiket;

        tbody.innerHTML = pageTickets.map((t, idx) => {
            const compactResolved = (t.resolved_at || '').replace(/\s*WITA|\s*WIB|\s*WIT/gi, '').replace(/\/20\d\d/, '');

            return `
            <tr class="hover:bg-[#121212] transition-colors border-b border-[#1c1c1c] last:border-b-0">
                <td class="py-1.5 lg:py-1 xl:py-1.5 2xl:py-2 px-1.5 sm:px-2.5 xl:px-3 2xl:px-4">
                    <div class="flex flex-col">
                        <span class="font-bold text-neutral-100 font-mono text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${t.pc_kode}</span>
                        <span class="sm:hidden text-neutral-500 font-mono text-[8.5px] mt-0.5">${compactResolved || '-'}</span>
                        <span class="hidden sm:inline text-neutral-500 font-mono text-[10px] lg:text-[9px] xl:text-[10px] 2xl:text-xs mt-0.5">${t.resolved_at || '-'}</span>
                    </div>
                </td>
                <td class="py-1.5 lg:py-1 xl:py-1.5 2xl:py-2 px-1.5 sm:px-2.5 xl:px-3 2xl:px-4 whitespace-nowrap">
                    <div class="flex flex-col items-start gap-0.5">
                        <span class="px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded bg-neutral-800 text-neutral-300 font-bold uppercase tracking-wider text-[8px] sm:text-[9px] lg:text-[9px] xl:text-[10px] 2xl:text-xs">${t.kategori}</span>
                        <span class="font-bold text-emerald-400 font-mono text-[10px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${formatRupiah(t.biaya)}</span>
                    </div>
                </td>
                <td class="py-1.5 lg:py-1 xl:py-1.5 2xl:py-2 px-1.5 sm:px-2.5 xl:px-3 2xl:px-4">
                    <div class="flex flex-col min-w-0 max-w-[70px] sm:max-w-[180px] md:max-w-[220px] xl:max-w-xs">
                        <div class="font-semibold text-neutral-200 truncate leading-tight text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm" title="${this.escapeHtml(t.judul || '')}">${this.escapeHtml(t.judul)}</div>
                        <div class="text-neutral-400 text-[8.5px] sm:text-[10px] lg:text-[9px] xl:text-[10px] 2xl:text-xs mt-0.5 truncate leading-tight" title="${this.escapeHtml(t.resolusi || '')}">${t.resolusi || '-'}</div>
                    </div>
                </td>
                <td class="py-1.5 lg:py-1 xl:py-1.5 2xl:py-2 px-1 sm:px-2.5 xl:px-3 2xl:px-4 text-center whitespace-nowrap">
                    <button type="button"  data-on-click="LaporanMaintenance.openDetailModal" data-on-click-args='${JSON.stringify([this.escapeHtml(t.id || ''), idx]).split("'").join("&#39;")}'
                        class="inline-flex items-center gap-1 p-1 sm:px-2 sm:py-0.5 lg:px-2 lg:py-0.5 xl:px-2.5 xl:py-1 2xl:px-3.5 2xl:py-1.5 bg-[#171717] hover:bg-[#242424] border border-[#2a2a2a] hover:border-neutral-500 text-neutral-300 hover:text-white rounded text-xs lg:text-[9px] xl:text-xs 2xl:text-sm font-semibold transition-colors shadow-sm" title="Lihat detail laporan">
                        <svg class="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-neutral-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span class="hidden sm:inline">Detail</span>
                    </button>
                </td>
            </tr>
        `;
        }).join('');

        this.renderPagination(this.totalItems);
    },
    };
})();
