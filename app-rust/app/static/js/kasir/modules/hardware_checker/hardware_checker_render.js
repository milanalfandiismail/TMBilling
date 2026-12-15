Object.assign(HardwareChecker, {
    renderRow(m) {
        const hasBaseline = !!m.hardware_baseline;
        const isHwMismatch = m.hardware_mismatch === true;

        let rowClass = 'hover:bg-[#0c0c0c] border-b border-[#1c1c1c] transition-colors';
        if (isHwMismatch) {
            rowClass = 'bg-red-950/20 hover:bg-red-950/30 border-b border-red-500/40 text-red-200';
        }

        let hwBadge = '';
        let hwStatusBadge = '';
        if (isHwMismatch) {
            hwBadge = `
                <span class="px-1.5 sm:px-2 py-0.5 rounded bg-red-950/80 border border-red-500/80 text-red-200 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 shrink-0 whitespace-nowrap" title="🚨 Ditukar">
                    <span class="sm:hidden">🚨</span><span class="hidden sm:inline">🚨 Ditukar</span>
                </span>`;
            hwStatusBadge = `
                <span class="px-2.5 py-1 rounded bg-red-950/80 border border-red-500/80 text-red-200 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
                    🚨 Ditukar
                </span>`;
        } else if (hasBaseline) {
            hwBadge = `
                <span class="px-1.5 sm:px-2 py-0.5 rounded bg-green-950/60 border border-green-500/50 text-green-300 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 shrink-0 whitespace-nowrap" title="🛡️ Aman">
                    <span class="sm:hidden">🛡️</span><span class="hidden sm:inline">🛡️ Aman</span>
                </span>`;
            hwStatusBadge = `
                <span class="px-2.5 py-1 rounded bg-green-950/60 border border-green-500/50 text-green-300 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
                    🛡️ Aman
                </span>`;
        } else {
            hwBadge = `
                <span class="px-1.5 sm:px-2 py-0.5 rounded bg-amber-950/50 border border-amber-600/50 text-amber-300 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 shrink-0 whitespace-nowrap" title="⚙️ Pending">
                    <span class="sm:hidden">⚙️</span><span class="hidden sm:inline">⚙️ Pending</span>
                </span>`;
            hwStatusBadge = `
                <span class="px-2.5 py-1 rounded bg-amber-950/50 border border-amber-600/50 text-amber-300 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
                    ⚙️ Pending
                </span>`;
        }

        const nicBadgeHtml = this.getNicSpeedBadge(m.nic_speed);
        const jamSingkat = (x) => {
            const t = x.hardware_last_sync || x.last_update;
            if (!t) return 'Baru saja';
            const teks = String(t).replace('T', ' ');
            const d = new Date(teks.slice(0, 10) + 'T' + teks.slice(11, 19) + 'Z');
            const runtime = window.__tmTz || {};
            const container = document.querySelector('[data-timezone]');
            const tz = runtime.name || container?.dataset?.timezone || 'Asia/Makassar';
            const tzLabel = runtime.label || container?.dataset?.timezoneLabel || 'WITA';
            if (isNaN(d.getTime())) return teks.slice(0, 16) + ' ' + tzLabel;
            const hasil = d.toLocaleString('sv-SE', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
            return hasil + ' ' + tzLabel;
        };

        let mismatchPill = '';
        if (isHwMismatch) {
            mismatchPill = `
                <div class="mt-1 text-[11px] font-mono text-red-300 line-clamp-1 max-w-[200px]" title="${this.escapeHtml(m.hardware_mismatch_desc || '')}">
                    ⚠️ ${this.escapeHtml(m.hardware_mismatch_desc || 'Mismatch')}
                </div>
            `;
        }

        return `
            <tr class="hardware-checker-row ${rowClass}">
                <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 whitespace-nowrap min-w-[50px] sm:min-w-[70px] xl:min-w-[120px]">
                    <div class="flex items-center gap-1 flex-wrap">
                        <span class="font-bold text-neutral-100 font-mono text-xs sm:text-sm xl:text-base">${this.escapeHtml(m.pc_kode)}</span>
                        <div class="2xl:hidden">${hwBadge}</div>
                    </div>
                    ${mismatchPill}
                </td>
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 whitespace-nowrap w-32">
                    ${hwStatusBadge}
                </td>
                <!-- Spesifikasi Hardware Compact (< 2xl: sm, md, lg, xl) -->
                <td class="2xl:hidden px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3.5">
                    <div class="text-[11px] sm:text-xs xl:text-sm text-neutral-200 font-mono font-medium truncate" title="CPU: ${this.escapeHtml(m.cpu_name || 'N/A')}">${this.escapeHtml(m.cpu_name || 'N/A')}</div>
                    <div class="text-[10px] sm:text-[11px] xl:text-xs text-neutral-400 font-mono truncate mt-0.5" title="GPU: ${this.escapeHtml(m.gpu_name || 'N/A')}">${this.escapeHtml(m.gpu_name || 'N/A')}</div>
                    <div class="hidden sm:block text-[10px] text-neutral-500 font-mono truncate mt-0.5" title="Motherboard: ${this.escapeHtml(m.motherboard || 'N/A')}">${this.escapeHtml(m.motherboard || 'N/A')}</div>
                </td>
                <!-- Wide Separate Columns (≥ 2xl) -->
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 min-w-[140px] max-w-[200px]">
                    <div class="text-xs xl:text-sm text-neutral-200 font-mono truncate" title="${this.escapeHtml(m.motherboard || 'N/A')}">${this.escapeHtml(m.motherboard || 'N/A')}</div>
                </td>
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 min-w-[150px] max-w-[200px]">
                    <div class="text-xs xl:text-sm text-neutral-200 font-mono truncate" title="${this.escapeHtml(m.cpu_name || 'N/A')}">${this.escapeHtml(m.cpu_name || 'N/A')}</div>
                </td>
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 min-w-[140px] max-w-[200px]">
                    <div class="text-xs xl:text-sm text-neutral-200 font-mono truncate" title="${this.escapeHtml(m.gpu_name || 'N/A')}">${this.escapeHtml(m.gpu_name || 'N/A')}</div>
                </td>
                <!-- RAM & LAN Compact (< 2xl: sm, md, lg, xl) -->
                <td class="2xl:hidden px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 text-center whitespace-nowrap w-12 sm:w-16 xl:w-24">
                    <div class="text-[11px] sm:text-xs xl:text-sm font-bold text-neutral-200 font-mono">${this.escapeHtml(m.total_ram || '--')}</div>
                    <div class="mt-0.5 sm:mt-1 flex items-center justify-center">${nicBadgeHtml}</div>
                </td>
                <!-- Separate RAM & LAN (≥ 2xl) -->
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 whitespace-nowrap min-w-[110px] font-mono">
                    <span class="text-xs xl:text-sm font-bold text-neutral-200">${this.escapeHtml(m.total_ram || '--')}</span>
                </td>
                <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-center whitespace-nowrap w-28">
                    ${nicBadgeHtml}
                </td>
                <td class="hidden lg:table-cell px-2 xl:px-4 py-2 xl:py-3.5 text-center whitespace-nowrap font-mono text-[10px] xl:text-xs w-[130px] xl:w-[165px]">
                    <span class="text-neutral-400">${this.escapeHtml(jamSingkat(m))}</span>
                </td>
                <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 text-center whitespace-nowrap w-[104px] sm:w-[156px] xl:w-[200px]">
                    <div class="flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5">
                        <button type="button"  data-on-click="HardwareChecker.showDetailModal" data-on-click-args='${JSON.stringify([m.pc_id]).split("'").join("&#39;")}' id="btn-detail-${m.pc_id}"
                            class="p-1 sm:px-2 sm:py-1 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-[10px] sm:text-xs font-bold rounded transition-colors flex items-center justify-center gap-1" title="Lihat detail spesifikasi lengkap">
                            <span>🔍</span> <span class="hidden md:inline">Detail</span>
                        </button>
                        <button type="button"  data-on-click="HardwareChecker.registerBaseline" data-on-click-args='${JSON.stringify([m.pc_id, this.escapeHtml(m.pc_kode)]).split("'").join("&#39;")}'
                            class="remote-hide-action p-1 sm:px-2 sm:py-1 bg-neutral-100 hover:bg-white text-black text-[10px] sm:text-xs font-bold rounded transition-colors flex items-center justify-center gap-1" title="Perbarui baseline hardware resmi">
                            <span>🔄</span> <span class="hidden md:inline">Baseline</span>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    },

    renderCard(m) {
        return this.renderRow(m);
    },

    renderTableWrapper(rowsHtml) {
        return `
            <div class="hardware-checker-table overflow-x-auto w-full border border-[#1c1c1c] rounded scrollbar-thin">
                <table class="w-full text-xs xl:text-sm">
                    <thead>
                        <tr class="text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-left font-bold whitespace-nowrap min-w-[50px] sm:min-w-[70px] xl:min-w-[120px]">PC</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap w-32">Status</th>
                            <!-- Spesifikasi Header (< 2xl: sm, md, lg, xl) -->
                            <th class="2xl:hidden px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-left font-bold min-w-[75px] sm:min-w-[110px]">Spesifikasi</th>
                            <!-- Wide Headers (≥ 2xl) -->
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap min-w-[140px]">Motherboard</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap min-w-[150px]">Processor</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap min-w-[140px]">Graphics</th>
                            <!-- RAM & LAN Header (< 2xl) -->
                            <th class="2xl:hidden px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-12 sm:w-16 xl:w-24">RAM & LAN</th>
                            <!-- Separate Headers (≥ 2xl) -->
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-left font-bold whitespace-nowrap min-w-[110px]">Total RAM</th>
                            <th class="hidden 2xl:table-cell px-3 xl:px-4 py-3 text-center font-bold whitespace-nowrap w-28">Network</th>
                            <th class="hidden lg:table-cell px-2 xl:px-4 py-2 xl:py-3 text-center font-bold whitespace-nowrap w-[130px] xl:w-[165px]">Waktu</th>
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-14 sm:w-24 xl:w-36">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },

    render(data) {
        const container = document.getElementById('hardware-checker-container');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-neutral-500 space-y-2 col-span-1 lg:col-span-2">
                    <span class="text-3xl mb-1">🖥️</span>
                    <p class="text-xs lg:text-sm xl:text-base font-bold text-neutral-200 uppercase tracking-wider">Belum Ada Data Monitor PC</p>
                    <p class="text-[10px] lg:text-xs text-neutral-500">Pastikan TMBilling Monitor Agent berjalan pada setiap client</p>
                </div>`;
            return;
        }

        const sortedData = [...data].sort((a, b) => {
            const grupA = Number(a.pc_grup_id || 0);
            const grupB = Number(b.pc_grup_id || 0);
            if (grupA !== grupB) return grupA - grupB;
            return (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        if (this.filterGroup !== 'all') {
            const filteredData = sortedData.filter(m => String(m.pc_grup_id || '0') === String(this.filterGroup));
            if (filteredData.length === 0) {
                container.innerHTML = `
                    <div class="flex flex-col items-center justify-center py-16 text-neutral-500 space-y-2 col-span-1 lg:col-span-2">
                        <span class="text-2xl mb-1">🔍</span>
                        <p class="text-xs lg:text-sm font-bold text-neutral-200 uppercase tracking-wider">Tidak Ada PC Pada Grup Ini</p>
                        <p class="text-[10px] lg:text-xs text-neutral-500">Silakan pilih grup lain pada filter di atas</p>
                    </div>`;
                return;
            }

            container.innerHTML = this.renderTableWrapper(filteredData.map(m => this.renderRow(m)).join(''));
            return;
        }

        // Grouping berdasarkan pc_grup_id saat "Semua Grup" (all)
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
        sortedGroupEntries.forEach((g, groupIndex) => {
            rowsHtml += `
                <tr class="bg-[#080808]/90 border-b border-[#202020]">
                    <td colspan="12" class="px-3 xl:px-4 ${groupIndex > 0 ? 'pt-8 sm:pt-9' : 'pt-3.5 sm:pt-4'} pb-2.5">
                        <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#141414] border border-[#262626] shadow-sm">
                            <span class="text-xs sm:text-sm font-black font-mono tracking-wider text-neutral-100 uppercase">${this.escapeHtml(g.name)}</span>
                            <span class="text-neutral-500 text-xs font-mono">&bull;</span>
                            <span class="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider">${g.items.length} UNIT</span>
                        </div>
                    </td>
                </tr>
                ${g.items.map(m => this.renderRow(m)).join('')}
            `;
        });

        container.innerHTML = this.renderTableWrapper(rowsHtml);
    }
});
