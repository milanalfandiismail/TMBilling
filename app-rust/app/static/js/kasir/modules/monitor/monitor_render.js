(function () {
    window.__TM_MonitorParts = window.__TM_MonitorParts || {};
    Object.assign(window.__TM_MonitorParts, {
    renderTable(data) {
        const container = document.getElementById('monitor-table');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-neutral-500">
                    <p class="text-base font-bold">Belum Ada Data Monitor</p>
                    <p class="text-xs lg:text-base text-neutral-600 mt-1">Pastikan C# Hardware Monitor Agent berjalan di client</p>
                </div>`;
            return;
        }

        // Sort data by group and pc_kode
        const sortedData = [...data].sort((a, b) => {
            const grupA = Number(a.pc_grup_id || 0);
            const grupB = Number(b.pc_grup_id || 0);
            if (grupA !== grupB) return grupA - grupB;
            return (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        const effectiveData = this.filterGroup !== 'all'
            ? sortedData.filter(m => String(m.pc_grup_id || '0') === String(this.filterGroup))
            : sortedData;

        if (effectiveData.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center py-16 text-neutral-500 space-y-2">
                    <span class="text-2xl mb-1">🔍</span>
                    <p class="text-xs lg:text-sm font-bold text-neutral-200 uppercase tracking-wider">Tidak Ada PC Pada Grup Ini</p>
                    <p class="text-[10px] lg:text-xs text-neutral-500">Silakan pilih grup lain pada filter di atas</p>
                </div>`;
            return;
        }

        // Grouping berdasarkan pc_grup_id
        const groupMap = new Map();
        effectiveData.forEach(m => {
            const gid = m.pc_grup_id !== null && m.pc_grup_id !== undefined ? String(m.pc_grup_id) : '0';
            const gname = m.pc_grup_nama || 'REGULER';
            if (!groupMap.has(gid)) {
                groupMap.set(gid, { id: Number(gid), name: gname, items: [] });
            }
            groupMap.get(gid).items.push(m);
        });

        const sortedGroupEntries = Array.from(groupMap.values()).sort((a, b) => a.id - b.id);

        let tableRows = '';

        sortedGroupEntries.forEach((g, groupIndex) => {
            tableRows += `
                <tr class="bg-[#080808]/90 border-b border-[#202020]">
                    <td colspan="12" class="px-3 xl:px-4 ${groupIndex > 0 ? 'pt-8 sm:pt-9' : 'pt-3.5 sm:pt-4'} pb-2.5">
                        <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#141414] border border-[#262626] shadow-sm">
                            <span class="text-xs sm:text-sm font-black font-mono tracking-wider text-neutral-100 uppercase">${Utils.escapeHtml(g.name)}</span>
                            <span class="text-neutral-500 text-xs font-mono">&bull;</span>
                            <span class="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-800/60 text-cyan-300 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider">${g.items.length} UNIT</span>
                        </div>
                    </td>
                </tr>`;

            g.items.forEach(m => {
                tableRows += window.__TM_MonitorRowBuilder.buildRow(m, this);
            });
        });

        // xss-reviewed: hanya angka dan kelas CSS dari state internal
        container.innerHTML = `
            <!-- Unified 1-Row Table Layout di Semua Breakpoint (sm, md, lg, xl, 2xl) -->
            <div class="overflow-x-auto w-full border border-[#1c1c1c] rounded scrollbar-thin">
                <table class="w-full text-xs xl:text-sm">
                    <thead>
                        <tr class="text-[9px] sm:text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-left font-bold whitespace-nowrap min-w-[38px] sm:min-w-[70px] xl:min-w-[120px]">PC</th>
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-left font-bold min-w-[55px] sm:min-w-[130px]">Spesifikasi</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap w-44 max-w-[180px]">Active Window</th>
                            <th class="px-0.5 sm:px-1.5 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-12 sm:w-20 xl:w-28">CPU Usage</th>
                            <!-- Suhu Header for md, lg, xl (< 2xl) -->
                            <th class="hidden md:table-cell 2xl:hidden px-1.5 xl:px-3 py-2 xl:py-3 text-center font-bold whitespace-nowrap w-16 xl:w-24">Suhu</th>
                            <!-- Separate Temp Headers (≥ 2xl) -->
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-center font-bold whitespace-nowrap w-24">CPU Temp</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-center font-bold whitespace-nowrap w-24">GPU Temp</th>
                            <!-- RAM & LAN Header (< 2xl) -->
                            <th class="2xl:hidden px-0.5 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-10 sm:w-16 xl:w-24">RAM & LAN</th>
                            <!-- Separate RAM & Network Headers (≥ 2xl) -->
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-center font-bold whitespace-nowrap w-20">RAM</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-center font-bold whitespace-nowrap w-28">Network</th>
                            <th class="hidden lg:table-cell px-2 xl:px-4 py-2 xl:py-3 text-right font-bold whitespace-nowrap min-w-[85px] xl:w-32">Terakhir Aktif</th>
                            <th class="px-0.5 sm:px-1 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-8 sm:w-12">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">
                        ${tableRows}
                    </tbody>
                </table>
            </div>`;
    }
    });
})();
