(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const row = {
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
                <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 min-w-[60px] sm:min-w-[90px] xl:min-w-[130px]">
                    <div class="flex flex-col items-start gap-1">
                        <span class="font-bold text-neutral-100 font-mono text-xs sm:text-sm xl:text-base">${this.escapeHtml(m.pc_kode)}</span>
                        ${hwBadge}
                    </div>
                    ${mismatchPill}
                </td>
                <td class="px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 min-w-[150px] sm:min-w-[220px] lg:min-w-0">
                    <div class="text-[11px] sm:text-xs xl:text-sm text-neutral-200 font-mono font-medium break-words whitespace-normal" title="CPU: ${this.escapeHtml(m.cpu_name || 'N/A')}">${this.escapeHtml(m.cpu_name || 'N/A')}</div>
                    <div class="text-[10px] sm:text-[11px] xl:text-xs text-neutral-400 font-mono break-words whitespace-normal mt-0.5" title="GPU: ${this.escapeHtml(m.gpu_name || 'N/A')}">${this.escapeHtml(m.gpu_name || 'N/A')}</div>
                    <div class="text-[10px] sm:text-[11px] xl:text-xs text-neutral-500 font-mono break-words whitespace-normal mt-0.5" title="Motherboard: ${this.escapeHtml(m.motherboard || 'N/A')}">${this.escapeHtml(m.motherboard || 'N/A')}</div>
                </td>
                <td class="px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 text-center whitespace-nowrap w-16 sm:w-20 xl:w-28">
                    <div class="text-[11px] sm:text-xs xl:text-sm font-bold text-neutral-200 font-mono">${this.escapeHtml(m.total_ram || '--')}</div>
                    <div class="mt-0.5 sm:mt-1 flex items-center justify-center">${nicBadgeHtml}</div>
                </td>
                <td class="px-2 xl:px-4 py-2 xl:py-3.5 text-center whitespace-nowrap font-mono text-[10px] xl:text-xs w-[110px] sm:w-[140px] xl:w-[165px]">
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
    };
    window.__TM_HardwareCheckerParts.row = row;
})();
