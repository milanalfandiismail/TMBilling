(function () {
    const ns = window.__TM_ShiftHistory || (window.__TM_ShiftHistory = {});
    ns.historyRender = {
    renderHistoryPagination(totalCount) {
        const paginationContainer = document.getElementById('shift-history-pagination');
        const pageInfo = document.getElementById('shift-history-page-info');
        const prevBtn = document.getElementById('shift-history-prev-btn');
        const nextBtn = document.getElementById('shift-history-next-btn');

        if (!paginationContainer) return;

        if (totalCount === 0) {
            paginationContainer.classList.add('hidden');
            return;
        }

        paginationContainer.classList.remove('hidden');
        paginationContainer.classList.add('flex');

        const startIdx = (this.historyCurrentPage - 1) * this.historyPerPage + 1;
        const endIdx = Math.min(this.historyCurrentPage * this.historyPerPage, totalCount);

        if (pageInfo) {
            pageInfo.innerHTML = `Menampilkan <span class="font-bold text-neutral-200">${Number(startIdx)}</span> - <span class="font-bold text-neutral-200">${Number(endIdx)}</span> dari <span class="font-bold text-neutral-200">${Number(totalCount)}</span> shift`;
        }

        if (prevBtn) {
            prevBtn.disabled = this.historyCurrentPage <= 1;
        }
        if (nextBtn) {
            nextBtn.disabled = this.historyCurrentPage >= this.historyTotalPages;
        }
    },

    prevHistoryPage() {
        if (this.historyCurrentPage > 1) {
            this.historyCurrentPage--;
            this.renderHistoryTable();
        }
    },

    nextHistoryPage() {
        if (this.historyCurrentPage < this.historyTotalPages) {
            this.historyCurrentPage++;
            this.renderHistoryTable();
        }
    },

    renderHistoryTable() {
        const container = document.getElementById('shift-history-rows');
        if (!container) return;

        const shifts = this._lastShifts || [];
        this.historyTotalPages = Math.ceil(shifts.length / this.historyPerPage) || 1;
        this.historyCurrentPage = Math.max(1, Math.min(this.historyCurrentPage, this.historyTotalPages));

        if (shifts.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center py-6 text-neutral-500 text-xs">
                        Tidak ada data riwayat shift ditemukan
                    </td>
                </tr>
            `;
            this.renderHistoryPagination(0);
            return;
        }

        const startIndex = (this.historyCurrentPage - 1) * this.historyPerPage;
        const pageShifts = shifts.slice(startIndex, startIndex + this.historyPerPage);

        container.innerHTML = pageShifts.map(s => {
            const isForceClose = (s.catatan || '').includes('[FORCE CLOSE');
            let selisihBadge = '';
            if (s.selisih !== null && s.selisih !== undefined) {
                if (s.selisih > 0) {
                    selisihBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] lg:text-[9px] xl:text-xs font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-800/40 font-mono whitespace-nowrap">+${Utils.formatRawRupiah(s.selisih)}</span>`;
                } else if (s.selisih < 0) {
                    selisihBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] lg:text-[9px] xl:text-xs font-bold bg-red-950/70 text-red-400 border border-red-800/40 font-mono whitespace-nowrap">-${Utils.formatRawRupiah(Math.abs(s.selisih))}</span>`;
                } else {
                    selisihBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] lg:text-[9px] xl:text-xs font-bold bg-neutral-800 text-neutral-300 font-mono whitespace-nowrap">Rp 0</span>`;
                }
            } else {
                selisihBadge = '<span class="text-neutral-500 font-mono text-[10px] lg:text-[9px] xl:text-xs whitespace-nowrap">-</span>';
            }

            const tMulai = s.waktu_mulai ? s.waktu_mulai.split(' ')[1] : '-';
            const tSelesai = s.waktu_selesai ? s.waktu_selesai.split(' ')[1] : '-';
            const dMulai = s.waktu_mulai ? s.waktu_mulai.split(' ')[0].replace(/\/20\d\d/, '') : '';

            const statusBadge = isForceClose
                ? '<span class="px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] xl:text-xs font-bold bg-red-950/70 text-red-400 border border-red-800/40 whitespace-nowrap"><span class="sm:hidden">FC</span><span class="hidden sm:inline">FORCE CLOSE</span></span>'
                : '<span class="px-1 sm:px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] xl:text-xs font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-800/40 whitespace-nowrap"><span class="sm:hidden">SEL</span><span class="hidden sm:inline">SELESAI</span></span>';

            return `
                <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs lg:text-[10px] xl:text-xs 2xl:text-sm">
                    <!-- ID on >= lg -->
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono text-neutral-400 whitespace-nowrap">#${s.id}</td>
                    
                    <!-- Petugas & Waktu -->
                    <td class="px-1 sm:px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 whitespace-nowrap">
                        <div class="font-bold text-neutral-200 truncate max-w-[55px] sm:max-w-[130px] lg:max-w-[100px] xl:max-w-[150px]" title="${Utils.escapeHtml(s.kasir_nama || 'Kasir')}">
                            <span class="lg:hidden text-neutral-500 font-mono font-normal">#${s.id} </span>${Utils.escapeHtml(s.kasir_nama || 'Kasir')}
                        </div>
                        <div class="sm:hidden text-[9px] text-neutral-500 font-mono leading-tight">${dMulai ? `<div>${dMulai}</div>` : ''}<div>${tMulai}-${tSelesai}</div></div>
                        <div class="hidden sm:block text-[10px] lg:text-[8.5px] xl:text-[10px] 2xl:text-xs text-neutral-500 font-mono whitespace-nowrap">${s.waktu_mulai ? s.waktu_mulai.split(' ')[0] : ''} ${tMulai} s/d ${tSelesai}</div>
                    </td>

                    <!-- Modal Awal on >= lg -->
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono text-neutral-300 whitespace-nowrap">${Utils.formatRupiah(s.modal_awal || 0)}</td>
                    
                    <!-- Penerimaan on < lg (Billing & Kantin combined) -->
                    <td class="lg:hidden px-1 sm:px-2 py-1.5 font-mono whitespace-nowrap">
                        <div class="text-neutral-200 text-[10px] sm:text-[11px] font-semibold">${Utils.formatRupiah(s.total_billing || 0)}</div>
                        <div class="text-neutral-400 text-[9px] sm:text-[10px]">${Utils.formatRupiah(s.total_kantin || 0)}</div>
                    </td>

                    <!-- Billing & Kantin separate on >= lg -->
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono text-neutral-300 whitespace-nowrap">${Utils.formatRupiah(s.total_billing || 0)}</td>
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono text-neutral-300 whitespace-nowrap">${Utils.formatRupiah(s.total_kantin || 0)}</td>

                    <!-- Kas & Selisih on < lg (Uang Fisik & Selisih combined) -->
                    <td class="lg:hidden px-1 sm:px-2 py-1.5 font-mono whitespace-nowrap">
                        <div class="font-bold text-neutral-100 text-[10px] sm:text-[11px]">${s.uang_fisik !== null && s.uang_fisik !== undefined ? Utils.formatRupiah(s.uang_fisik) : '-'}</div>
                        <div class="mt-0.5">${selisihBadge}</div>
                    </td>

                    <!-- Uang Fisik & Selisih separate on >= lg -->
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono font-bold text-neutral-100 whitespace-nowrap">${s.uang_fisik !== null && s.uang_fisik !== undefined ? Utils.formatRupiah(s.uang_fisik) : '-'}</td>
                    <td class="hidden lg:table-cell px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 whitespace-nowrap">${selisihBadge}</td>

                    <!-- Status (both) -->
                    <td class="px-1 sm:px-2.5 lg:px-2 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 whitespace-nowrap">${statusBadge}</td>

                    <!-- Aksi (both) -->
                    <td class="px-0.5 sm:px-2 lg:px-2.5 xl:px-3 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 text-right whitespace-nowrap">
                        <div class="flex items-center justify-end gap-0.5 sm:gap-1">
                            <button  data-on-click="Shift.viewShiftDetail" data-on-click-args='${JSON.stringify([s.id]).split("'").join("&#39;")}' title="Lihat Rekapitulasi"
                                class="p-1 lg:p-0.5 xl:p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white transition-colors">
                                <svg class="w-3.5 h-3.5 lg:w-3 lg:h-3 xl:w-4 xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                            </button>
                            <button  data-on-click="Shift.printThermalReceipt" data-on-click-args='${JSON.stringify([s.id]).split("'").join("&#39;")}' title="Cetak Struk Thermal 58mm"
                                class="p-1 lg:p-0.5 xl:p-1.5 rounded bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/40 text-amber-400 hover:text-amber-300 transition-colors">
                                <svg class="w-3.5 h-3.5 lg:w-3 lg:h-3 xl:w-4 xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderHistoryPagination(shifts.length);
    },
    };
})();
