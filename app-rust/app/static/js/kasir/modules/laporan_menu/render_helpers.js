(function () {
    window.__TM_LaporanMenu = window.__TM_LaporanMenu || {};
    window.__TM_LaporanMenu.helpers = {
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
                    let colorClass = 'text-sky-400';
                    if (mLower === 'tunai') colorClass = 'text-amber-400';
                    else if (mLower === 'qris') colorClass = 'text-emerald-400';

                    return `
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#111] border border-[#262626] text-xs xl:text-xs 2xl:text-sm font-mono">
                            <span class="${colorClass} font-sans font-bold">${Utils.escapeHtml(method)}</span>
                            <span class="text-neutral-100 font-bold">${Utils.formatRupiah(d.total || 0)}</span>
                            <span class="text-neutral-500 text-[10px] sm:text-[11px] xl:text-xs">(${d.count})</span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    _renderMenuItemCell(tm, isMobile = false) {
        let items = [];
        if (Array.isArray(tm.items_detail) && tm.items_detail.length > 0) {
            items = tm.items_detail;
        } else if (tm.menu_nama) {
            // Fallback parse dari string menu_nama: "Item A x2, Item B x1"
            items = tm.menu_nama.split(', ').map(part => {
                const match = part.match(/^(.*?)\s*x(\d+)$/);
                if (match) {
                    return { nama: match[1].trim(), jumlah: parseInt(match[2], 10), harga: 0, harga_satuan: 0 };
                }
                return { nama: part.trim(), jumlah: 1, harga: 0, harga_satuan: 0 };
            });
        }

        const safeNota = (tm.no_nota || '').replace(/'/g, "\\'");

        if (items.length === 0) {
            return `<span class="text-neutral-500 font-mono text-xs">-</span>`;
        }

        // 1 Item saja
        if (items.length === 1) {
            const it = items[0];
            return `
                <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-semibold text-neutral-200 text-xs xl:text-sm leading-tight break-words" title="${Utils.escapeHtml(it.nama)}">
                        ${Utils.escapeHtml(it.nama)}
                    </span>
                    <span class="text-[10px] xl:text-[11px] text-neutral-400 font-mono whitespace-nowrap bg-neutral-900 px-1 py-0.5 rounded border border-[#222]">
                        x${Utils.escapeHtml(it.jumlah || 1)}
                    </span>
                </div>
            `;
        }

        // 2 Item
        if (items.length === 2) {
            return `
                <div class="flex flex-col gap-0.5 leading-tight text-left">
                    <div class="flex items-center gap-1 text-xs xl:text-sm">
                        <span class="font-semibold text-neutral-200 truncate" title="${Utils.escapeHtml(items[0].nama)}">${Utils.escapeHtml(items[0].nama)}</span>
                        <span class="text-[10px] text-neutral-400 font-mono whitespace-nowrap">x${Utils.escapeHtml(items[0].jumlah)}</span>
                    </div>
                    <div class="flex items-center gap-1 text-[11px] xl:text-xs text-neutral-400">
                        <span class="truncate" title="${Utils.escapeHtml(items[1].nama)}">${Utils.escapeHtml(items[1].nama)}</span>
                        <span class="font-mono whitespace-nowrap">x${Utils.escapeHtml(items[1].jumlah)}</span>
                    </div>
                </div>
            `;
        }

        // 3 atau lebih item (hingga 10 item) -> Smart Preview + Chip Ekspansi
        const first = items[0];
        const remaining = items.length - 1;

        return `
            <div class="flex flex-col gap-1 items-start leading-tight text-left">
                <div class="flex items-center gap-1.5 text-xs xl:text-sm max-w-full">
                    <span class="font-semibold text-neutral-200 truncate" title="${Utils.escapeHtml(first.nama)}">
                        ${Utils.escapeHtml(first.nama)}
                    </span>
                    <span class="text-[10px] xl:text-[11px] text-neutral-400 font-mono whitespace-nowrap bg-neutral-900 px-1 py-0.5 rounded border border-[#222]">
                        x${Utils.escapeHtml(first.jumlah)}
                    </span>
                </div>
                <button type="button"  data-on-click="LaporanMenu.showDetailItemsModal" data-on-click-args='${JSON.stringify([safeNota]).split("'").join("&#39;")}'
                    class="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#141414] hover:bg-neutral-800 text-amber-400 hover:text-amber-300 border border-[#2a2a2a] transition-all cursor-pointer shadow-sm group">
                    <i class="fa-solid fa-list-ul text-[9px] text-neutral-400 group-hover:text-amber-300"></i>
                    <span>+${remaining} menu lainnya</span>
                    <span class="text-[9px] text-neutral-500 font-normal group-hover:text-neutral-300">&rarr;</span>
                </button>
            </div>
        `;
    },

    showDetailItemsModal(noNota) {
        if (!this.allData || !this.allData.history_menu) return;
        const tm = this.allData.history_menu.find(m => String(m.no_nota) === String(noNota));
        if (!tm) return;

        const modal = document.getElementById('modal-laporan-menu-detail');
        if (!modal) return;

        // Subtitle Nota & Waktu
        const notaWaktu = document.getElementById('modal-menu-nota-waktu');
        if (notaWaktu) {
            const pemesananLabel = tm.pc_kode ? (tm.pc_kode === 'Tempat' || tm.pc_kode === 'Dine In' ? 'Makan di Tempat' : `PC: ${tm.pc_kode}`) : 'Take Away';
            notaWaktu.textContent = `No. Nota: ${tm.no_nota || '-'} • ${tm.waktu || '-'} • ${pemesananLabel} (${tm.kasir_nama || 'Kasir'})`;
        }

        // Parse items detail
        let items = [];
        if (Array.isArray(tm.items_detail) && tm.items_detail.length > 0) {
            items = tm.items_detail;
        } else if (tm.menu_nama) {
            items = tm.menu_nama.split(', ').map(part => {
                const match = part.match(/^(.*?)\s*x(\d+)$/);
                if (match) {
                    return { nama: match[1].trim(), jumlah: parseInt(match[2], 10), harga: 0, harga_satuan: 0 };
                }
                return { nama: part.trim(), jumlah: 1, harga: 0, harga_satuan: 0 };
            });
        }

        const totalItemEl = document.getElementById('modal-menu-total-item');
        const totalQtyEl = document.getElementById('modal-menu-total-qty');
        const totalHargaEl = document.getElementById('modal-menu-total-harga');

        if (totalItemEl) totalItemEl.textContent = `${items.length} Menu`;
        if (totalQtyEl) totalQtyEl.textContent = `${tm.jumlah || 0} Pcs`;
        if (totalHargaEl) totalHargaEl.textContent = Utils.formatRupiah(tm.total_harga || 0);

        // Populate Table Rincian
        const tbody = document.getElementById('modal-menu-items-table');
        if (tbody) {
            tbody.innerHTML = items.map((it, idx) => {
                const hargaSatuan = it.harga_satuan ? Utils.formatRupiah(it.harga_satuan) : '-';
                const subtotal = it.harga ? Utils.formatRupiah(it.harga) : '-';
                return `
                    <tr class="hover:bg-[#0c0c0c] transition-colors">
                        <td class="px-3 py-2 text-neutral-500 text-center">${idx + 1}</td>
                        <td class="px-3 py-2 font-semibold text-neutral-200">${Utils.escapeHtml(it.nama)}</td>
                        <td class="px-3 py-2 text-center font-bold text-neutral-300">${Utils.escapeHtml(it.jumlah)}</td>
                        <td class="px-3 py-2 text-right text-neutral-400">${hargaSatuan}</td>
                        <td class="px-3 py-2 text-right font-bold text-emerald-400">${subtotal}</td>
                    </tr>
                `;
            }).join('');
        }

        // Print button
        const printBtn = document.getElementById('modal-menu-print-btn');
        if (printBtn) {
            printBtn.onclick = () => LaporanMenu.printStruk(tm.id);
        }

        modal.classList.remove('hidden');
    },

    closeDetailItemsModal() {
        const modal = document.getElementById('modal-laporan-menu-detail');
        if (modal) modal.classList.add('hidden');
    },
    };
})();
