// app/static/js/kasir/modules/laporan/laporan_table.js
(function () {
    window.__TM_LaporanParts = window.__TM_LaporanParts || {};
    window.__TM_LaporanParts.table = {
    _buildMobileCardsHtml(transaksiList) {
        return `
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
                </div>`;
    },

    _buildDesktopTableHtml(transaksiList) {
        return `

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
    }
    };
})();
