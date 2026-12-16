(function () {
    window.__TM_LaporanMenu = window.__TM_LaporanMenu || {};
    window.__TM_LaporanMenu.table = {
        detailTable(menuList, getPemesananLabel, self) {
            return `
                <!-- Mobile / Tablet Card View (<1024px) -->
                <div class="lg:hidden space-y-2 mb-2">
                    ${menuList.map(tm => `
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-2 space-y-1.5">
                            <div class="flex items-center justify-between">
                                <div class="flex flex-col">
                                    <span class="font-mono font-bold text-neutral-200 text-xs">${Utils.escapeHtml(tm.no_nota || '-')}</span>
                                    <span class="text-[10px] text-neutral-500 font-mono">${Utils.escapeHtml(tm.waktu || '-')}</span>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <span class="px-2 py-0.5 rounded text-[9px] font-bold ${tm.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'}">${Utils.escapeHtml(tm.metode_pembayaran || 'Tunai')}</span>
                                    <span class="text-[9px] text-neutral-400 px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800">${getPemesananLabel(tm.pc_kode)}</span>
                                </div>
                            </div>
                            <div class="flex items-center justify-between pt-1.5 border-t border-[#1a1a1a] gap-2">
                                <div class="flex flex-col flex-1 min-w-0">
                                    ${self._renderMenuItemCell(tm, true)}
                                    <span class="text-[10px] text-neutral-400 mt-1">Total Qty: <strong class="font-mono text-neutral-200">${Utils.escapeHtml(tm.jumlah || 0)}</strong></span>
                                </div>
                                <div class="text-right">
                                    <div class="font-mono font-bold text-neutral-100 text-xs">${Utils.formatRupiah(tm.total_harga || 0)}</div>
                                    <div class="text-[10px] text-neutral-500 font-mono">
                                        Kembali: <span class="text-emerald-400 font-bold">${tm.kembalian ? Utils.formatRupiah(tm.kembalian) : '-'}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="flex items-center justify-between pt-1 border-t border-[#1a1a1a]">
                                <span class="text-[10px] text-neutral-400 font-medium">Kasir: <span class="text-neutral-300">${Utils.escapeHtml(tm.kasir_nama || '-')}</span></span>
                                <button  data-on-click="LaporanMenu.printStruk" data-on-click-args='${JSON.stringify([parseInt(tm.id, 10)]).split("'").join("&#39;")}' class="px-2 py-0.5 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 text-[10px] font-bold rounded transition-colors inline-flex items-center gap-1">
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
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-left font-bold">Item Menu & Qty</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-right font-bold">Total & Pembayaran</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-left font-bold">Metode & Pemesanan</th>
                                <th class="px-2.5 xl:px-3 py-1 lg:py-1 xl:py-2 text-right font-bold">Kasir & Aksi</th>
                            </tr>
                            <!-- Wide Desktop View Header (11 columns for 2xl: ≥1536px) -->
                            <tr class="hidden 2xl:table-row text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c]">
                                <th class="w-32 xl:w-36 px-2.5 2xl:px-3 py-1.5 text-left font-bold">Waktu</th>
                                <th class="w-28 xl:w-32 px-2.5 2xl:px-3 py-1.5 text-left font-bold">Nota</th>
                                <th class="min-w-[170px] px-2.5 2xl:px-3 py-1.5 text-left font-bold">Item Menu</th>
                                <th class="w-14 px-2 2xl:px-2.5 py-1.5 text-center font-bold">Jumlah</th>
                                <th class="w-24 px-2.5 2xl:px-3 py-1.5 text-right font-bold">Total</th>
                                <th class="w-24 px-2.5 2xl:px-3 py-1.5 text-right font-bold">Tunai</th>
                                <th class="w-24 px-2.5 2xl:px-3 py-1.5 text-right font-bold">Kembalian</th>
                                <th class="w-20 xl:w-24 px-2 2xl:px-2.5 py-1.5 text-left font-bold">Metode</th>
                                <th class="w-24 xl:w-28 px-2 2xl:px-2.5 py-1.5 text-left font-bold">Pemesanan</th>
                                <th class="w-20 xl:w-24 px-2 2xl:px-2.5 py-1.5 text-left font-bold">Kasir</th>
                                <th class="w-16 xl:w-20 px-2 2xl:px-2.5 py-1.5 text-center font-bold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">
                            ${menuList.map(tm => `
                                <tr class="hover:bg-[#0c0c0c] transition-colors">
                                    <!-- Compact Cells (5 items for lg & xl) -->
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden">
                                        <div class="flex flex-col text-left">
                                             <span class="font-mono font-bold text-neutral-200 text-xs xl:text-sm whitespace-nowrap">${Utils.escapeHtml(tm.no_nota || '-')}</span>
                                             <span class="text-[9px] xl:text-[10px] text-neutral-500 font-mono mt-0.5 whitespace-nowrap">${Utils.escapeHtml(tm.waktu || '-')}</span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1.5 hidden lg:table-cell 2xl:hidden align-middle">
                                        <div class="flex flex-col text-left">
                                             ${self._renderMenuItemCell(tm, false)}
                                             <span class="text-[9px] xl:text-[10px] text-neutral-400 mt-0.5">Total Qty: <strong class="font-mono text-neutral-300">${Utils.escapeHtml(tm.jumlah || 0)}</strong></span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden text-right">
                                        <div class="flex flex-col text-right">
                                             <span class="font-mono font-bold text-neutral-200 text-xs xl:text-sm whitespace-nowrap">${Utils.formatRupiah(tm.total_harga || 0)}</span>
                                             <span class="text-[9px] xl:text-[10px] text-neutral-500 font-mono mt-0.5 whitespace-nowrap">
                                                 Bayar: ${tm.tunai ? Utils.formatRupiah(tm.tunai) : '-'} <span class="text-neutral-600">|</span> Kembali: <span class="text-emerald-400 font-bold">${tm.kembalian ? Utils.formatRupiah(tm.kembalian) : '-'}</span>
                                             </span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden">
                                        <div class="flex flex-col items-start gap-0.5">
                                             <span class="px-1.5 py-0.5 rounded text-[9px] xl:text-[10px] font-bold ${tm.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'}">${Utils.escapeHtml(tm.metode_pembayaran || 'Tunai')}</span>
                                             <span class="text-[9px] xl:text-[10px] text-neutral-400 whitespace-nowrap">${getPemesananLabel(tm.pc_kode)}</span>
                                        </div>
                                    </td>
                                    <td class="px-2.5 xl:px-3 py-1 hidden lg:table-cell 2xl:hidden text-right">
                                        <div class="flex flex-col items-end gap-1">
                                             <span class="text-neutral-300 font-medium text-xs xl:text-sm whitespace-nowrap">${Utils.escapeHtml(tm.kasir_nama || '-')}</span>
                                             <button  data-on-click="LaporanMenu.printStruk" data-on-click-args='${JSON.stringify([parseInt(tm.id, 10)]).split("'").join("&#39;")}' class="px-2 py-0.5 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 text-[10px] xl:text-xs font-bold rounded transition-colors inline-flex items-center gap-1">
                                                 <span>Cetak</span>
                                             </button>
                                        </div>
                                    </td>

                                    <!-- Separated Wide Desktop Cells (11 columns for 2xl: ≥1536px) -->
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 text-neutral-400 font-mono text-xs whitespace-nowrap align-middle">
                                        ${Utils.escapeHtml(tm.waktu || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 font-mono font-bold text-neutral-200 text-xs whitespace-nowrap align-middle">
                                        ${tm.no_nota || '-'}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 align-middle">
                                        ${self._renderMenuItemCell(tm, false)}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2 2xl:px-2.5 py-1.5 text-center font-mono font-bold text-neutral-300 text-xs xl:text-xs 2xl:text-sm whitespace-nowrap align-middle">
                                        ${Utils.escapeHtml(tm.jumlah || 0)}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 text-right font-mono font-bold text-neutral-200 text-xs xl:text-xs 2xl:text-sm whitespace-nowrap align-middle">
                                        ${Utils.formatRupiah(tm.total_harga || 0)}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 text-right font-mono text-neutral-300 text-xs xl:text-xs 2xl:text-sm whitespace-nowrap align-middle">
                                        ${tm.tunai ? Utils.formatRupiah(tm.tunai) : '-'}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2.5 2xl:px-3 py-1.5 text-right font-mono font-bold text-emerald-400 text-xs xl:text-xs 2xl:text-sm whitespace-nowrap align-middle">
                                        ${tm.kembalian ? Utils.formatRupiah(tm.kembalian) : '-'}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2 2xl:px-2.5 py-1.5 whitespace-nowrap align-middle">
                                        <span class="px-2 py-0.5 rounded text-[9px] xl:text-[10px] font-bold ${tm.metode_pembayaran === 'Tunai' ? 'bg-neutral-800 text-neutral-300' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'}">${Utils.escapeHtml(tm.metode_pembayaran || 'Tunai')}</span>
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2 2xl:px-2.5 py-1.5 text-neutral-400 text-[11px] xl:text-xs whitespace-nowrap align-middle">
                                        ${getPemesananLabel(tm.pc_kode)}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2 2xl:px-2.5 py-1.5 text-neutral-300 font-medium text-xs xl:text-xs 2xl:text-sm whitespace-nowrap align-middle">
                                        ${Utils.escapeHtml(tm.kasir_nama || '-')}
                                    </td>
                                    <td class="hidden 2xl:table-cell px-2 2xl:px-2.5 py-1.5 text-center whitespace-nowrap align-middle">
                                        <button  data-on-click="LaporanMenu.printStruk" data-on-click-args='${JSON.stringify([parseInt(tm.id, 10)]).split("'").join("&#39;")}' class="px-2 py-0.5 xl:px-2.5 xl:py-1 bg-neutral-900 border border-[#2a2a2a] hover:bg-neutral-800 text-neutral-300 hover:text-white text-[10px] xl:text-xs font-bold rounded transition-colors inline-flex items-center gap-1 shadow-sm">
                                            <i class="fa-solid fa-print text-[10px] text-neutral-400"></i>
                                            <span>Cetak</span>
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>`;
        }
    };
})();
