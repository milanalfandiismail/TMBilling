(function () {
    window.__TM_GrupParts = window.__TM_GrupParts || {};
    Object.assign(window.__TM_GrupParts, {
    render(list = null) {
        if (Array.isArray(list)) this._allGrupList = list;
        const area = document.getElementById('grup-table');
        if (!area) return;

        let filtered = this._allGrupList || [];
        if (this.searchQuery) {
            const q = this.searchQuery;
            filtered = filtered.filter(g => 
                (g.nama && g.nama.toLowerCase().includes(q)) ||
                (g.keterangan && g.keterangan.toLowerCase().includes(q)) ||
                String(g.id).includes(q)
            );
        }

        if (filtered.length === 0) {
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            area.innerHTML = `
                <div class="flex flex-col items-center justify-center py-10 sm:py-14 2xl:py-20 text-neutral-500 bg-[#050505] border border-dashed border-[#1c1c1c] rounded">
                    <svg class="w-8 h-8 2xl:w-10 2xl:h-10 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 01-2-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                    <p class="text-xs 2xl:text-sm font-bold uppercase tracking-wider text-neutral-400">${this.searchQuery ? 'Grup Tidak Ditemukan' : 'Belum Ada Grup PC'}</p>
                    <p class="text-[10px] 2xl:text-xs text-neutral-600 mt-0.5">${this.searchQuery ? 'Coba kata kunci pencarian lain' : 'Tambahkan zona atau kelompok PC baru'}</p>
                </div>`;
            return;
        }

        const page = this.currentPage || 1;
        const perPage = this.perPage || this.getAdaptivePerPage();
        const total = filtered.length;
        const totalPages = Math.ceil(total / perPage) || 1;
        const safePage = Math.min(Math.max(1, page), totalPages);
        this.currentPage = safePage;
        const startIndex = (safePage - 1) * perPage;
        const pagedList = filtered.slice(startIndex, startIndex + perPage);

        const isKasir = Boolean(window.App && App.user && App.user.role === 'kasir');

        const rowsHtml = pagedList.map(g => {
            const safeNama = Utils.escapeHtml(g.nama);
            const safeKet = Utils.escapeHtml(g.keterangan || '-');
            const color = Utils.escapeHtml(g.warna || '#3b82f6');
            const pcCount = g.pc_count != null ? g.pc_count : (g.jumlah_pc != null ? g.jumlah_pc : null);

            return `
                <tr class="hover:bg-[#121212] transition-colors">
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center font-mono text-neutral-500 text-xs 2xl:text-sm">
                        #${g.id}
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left">
                        <div class="flex items-start sm:items-center gap-1.5 sm:gap-2 min-w-0">
                            <span class="w-2 h-2 sm:w-2.5 sm:h-2.5 mt-0.5 sm:mt-0 rounded-full shrink-0 shadow-sm" style="background-color: ${color};"></span>
                            <span class="px-2 py-0.5 rounded px-1.5 sm:px-2 text-[10px] sm:text-xs 2xl:text-sm font-bold tracking-wide uppercase inline-block max-w-full break-words font-mono" style="background-color: ${color}18; color: ${color}; border: 1px solid ${color}33;">
                                ${safeNama}
                            </span>
                        </div>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left">
                        <div class="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 min-w-0">
                            <span class="text-neutral-300 text-[11px] sm:text-xs 2xl:text-sm whitespace-normal break-words block min-w-0 max-w-full sm:max-w-xs xl:max-w-md">${safeKet}</span>
                            ${pcCount != null ? `<span class="hidden sm:inline-flex px-1.5 py-0.2 rounded bg-[#171717] border border-[#222] text-[10px] 2xl:text-xs font-mono text-neutral-400 shrink-0">${pcCount} PC</span>` : ''}
                        </div>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right remote-hide-action">
                        ${isKasir ? '' : `
                        <div class="flex flex-col sm:flex-row items-center justify-end gap-1 sm:gap-1.5 remote-hide-action">
                            <button  data-on-click="Grup.showEditModal" data-on-click-args='${JSON.stringify([g.id, g.nama, g.keterangan || '', color]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-blue-400 hover:bg-blue-600 hover:text-white transition-colors flex items-center justify-center shrink-0" 
                                title="Edit Grup">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            </button>
                            <button  data-on-click="Grup.archive" data-on-click-args='${JSON.stringify([g.id, safeNama]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-amber-400 hover:bg-amber-500 hover:text-black transition-colors flex items-center justify-center shrink-0" 
                                title="Arsipkan">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                            </button>
                            <button  data-on-click="Grup.delete" data-on-click-args='${JSON.stringify([g.id, safeNama]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center shrink-0" 
                                title="Hapus permanen">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>`}
                    </td>
                </tr>
            `;
        }).join('');

        let paginationHtml = '';
        if (totalPages > 1) {
            const btnCls = 'px-2.5 sm:px-3.5 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs font-bold rounded transition-colors';
            const pageArgs = (n) => JSON.stringify([n]).split("'").join("&#39;");
            paginationHtml = `
                <div class="flex flex-wrap items-center justify-between gap-2 min-h-[34px] mt-4 pt-3 border-t border-[#1c1c1c]">
                    <span class="text-[11px] sm:text-xs text-neutral-500 font-mono">Halaman ${safePage} dari ${totalPages}</span>
                    <div class="flex gap-2">
                        <button type="button" data-on-click="Grup.changePage" data-on-click-args='${pageArgs(safePage - 1)}' class="${btnCls} ${safePage <= 1 ? 'opacity-30 cursor-not-allowed' : ''}" ${safePage <= 1 ? 'disabled' : ''}>
                            &larr; Sebelum
                        </button>
                        <button type="button" data-on-click="Grup.changePage" data-on-click-args='${pageArgs(safePage + 1)}' class="${btnCls} ${safePage >= totalPages ? 'opacity-30 cursor-not-allowed' : ''}" ${safePage >= totalPages ? 'disabled' : ''}>
                            Selanjutnya &rarr;
                        </button>
                    </div>
                </div>
            `;
        }

        // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
        area.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <span class="text-[10px] sm:text-xs text-neutral-500 font-mono">${total} Grup (${perPage} per Halaman)</span>
            </div>
            <div class="w-full overflow-hidden border border-[#1c1c1c] rounded">
                <table class="w-full table-fixed text-xs 2xl:text-sm">
                    <thead>
                        <tr class="text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center w-10 sm:w-12 font-bold">ID</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold w-[40%] sm:w-auto">Nama Grup / Zona</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Keterangan & PC</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right font-bold w-12 sm:w-28 remote-hide-action">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1a1a1a]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
            ${paginationHtml}
        `;
    }
    });
})();
