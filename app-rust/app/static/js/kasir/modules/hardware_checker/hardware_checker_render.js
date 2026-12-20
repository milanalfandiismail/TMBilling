Object.assign(HardwareChecker, {
    renderCard(m) {
        return this.renderMobileCard(m);
    },

    renderTableWrapper(rowsHtml, mobileHtml) {
        return [
            '<div class="hardware-checker-table hidden lg:block overflow-x-auto w-full border border-[#1c1c1c] rounded scrollbar-thin">',
            '<table class="w-full text-xs xl:text-sm">',
            '<thead>',
            '<tr class="text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">',
            '<th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-left font-bold whitespace-nowrap">PC</th>',
            '<th class="px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-left font-bold">Spesifikasi</th>',
            '<th class="px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap">RAM & LAN</th>',
            '<th class="px-2 xl:px-4 py-2 xl:py-3 text-center font-bold">Terakhir disinkronkan</th>',
            '<th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap">Aksi</th>',
            '</tr>',
            '</thead>',
            '<tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">',
            rowsHtml,
            '</tbody>',
            '</table>',
            '</div>',
            '<div class="hardware-checker-mobile lg:hidden w-full min-w-0">',
            mobileHtml,
            '</div>'
        ].join('');
    },

    render(data) {
        const container = document.getElementById('hardware-checker-container');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = [
                '<div class="flex flex-col items-center justify-center py-16 px-4 text-neutral-500 space-y-2 w-full min-w-0">',
                '<span class="text-3xl mb-1">🖥️</span>',
                '<p class="text-xs lg:text-sm font-bold text-neutral-200 uppercase tracking-wider text-center">Belum Ada Data Monitor PC</p>',
                '<p class="text-[10px] lg:text-xs text-neutral-500 text-center">Pastikan TMBilling Monitor Agent berjalan pada setiap client</p>',
                '</div>'
            ].join('');
            return;
        }

        const sortedData = [...data].sort((a, b) => {
            const grupA = Number(a.pc_grup_id || 0);
            const grupB = Number(b.pc_grup_id || 0);
            if (grupA !== grupB) return grupA - grupB;
            return (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        if (this.filterGroup && this.filterGroup !== 'all') {
            const filteredData = sortedData.filter(m => String(m.pc_grup_id || '0') === String(this.filterGroup));
            if (filteredData.length === 0) {
                container.innerHTML = [
                    '<div class="flex flex-col items-center justify-center py-16 px-4 text-neutral-500 space-y-2 w-full min-w-0">',
                    '<span class="text-2xl mb-1">🔍</span>',
                    '<p class="text-xs lg:text-sm font-bold text-neutral-200 uppercase tracking-wider text-center">Tidak Ada PC Pada Grup Ini</p>',
                    '<p class="text-[10px] lg:text-xs text-neutral-500 text-center">Silakan pilih grup lain pada filter di atas</p>',
                    '</div>'
                ].join('');
                return;
            }
            const rowsHtml = filteredData.map(m => this.renderRow(m)).join('');
            const mobileHtml = '<div class="space-y-1.5">' + filteredData.map(m => this.renderCard(m)).join('') + '</div>';
            container.innerHTML = this.renderTableWrapper(rowsHtml, mobileHtml);
            return;
        }

        const groupMap = new Map();
        sortedData.forEach(m => {
            const gid = m.pc_grup_id !== null && m.pc_grup_id !== undefined ? String(m.pc_grup_id) : '0';
            const gname = m.pc_grup_nama || 'REGULER';
            if (!groupMap.has(gid)) {
                groupMap.set(gid, { id: Number(gid), name: gname, items: [] });
            }
            groupMap.get(gid).items.push(m);
        });

        const sortedGroupEntries = Array.from(groupMap.values()).sort((a, b) => a.id - b.id);
        let rowsHtml = '';
        let mobileHtml = '';
        sortedGroupEntries.forEach((g, groupIndex) => {
            const pad = groupIndex > 0 ? 'pt-8 sm:pt-9' : 'pt-3.5 sm:pt-4';
            rowsHtml += [
                '<tr class="bg-[#080808]/90 border-b border-[#202020]">',
                '<td colspan="5" class="px-3 xl:px-4 ', pad, ' pb-2.5">',
                '<div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#141414] border border-[#262626] shadow-sm">',
                '<span class="text-xs sm:text-sm font-black font-mono tracking-wider text-neutral-100 uppercase">', this.escapeHtml(g.name), '</span>',
                '<span class="text-neutral-500 text-xs font-mono">&bull;</span>',
                '<span class="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider">', g.items.length, ' UNIT</span>',
                '</div>',
                '</td>',
                '</tr>',
                g.items.map(m => this.renderRow(m)).join('')
            ].join('');
            mobileHtml += this.renderMobileGroup(g.name, g.items.length, groupIndex, g.items.map(m => this.renderCard(m)).join(''));
        });

        container.innerHTML = this.renderTableWrapper(rowsHtml, mobileHtml);
    }
});
