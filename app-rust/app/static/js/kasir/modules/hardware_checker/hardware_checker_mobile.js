(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};

    const formatSync = (x) => {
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

    const mobile = {
        renderMobileCard(m) {
            const hasBaseline = !!m.hardware_baseline;
            const isHwMismatch = m.hardware_mismatch === true;
            const cardClass = isHwMismatch
                ? 'bg-red-950/20 border-red-500/40 text-red-200'
                : 'bg-[#080808] border-[#1c1c1c]';
            let hwBadge = '';
            if (isHwMismatch) {
                hwBadge = '<span class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-950/80 border border-red-500/80 text-red-200 text-[9px] font-bold uppercase tracking-wider" title="Ditukar">\u{1F6A8} Ditukar</span>';
            } else if (hasBaseline) {
                hwBadge = '<span class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-green-950/60 border border-green-500/50 text-green-300 text-[9px] font-bold uppercase tracking-wider" title="Aman">\u{1F6E1}\uFE0F Aman</span>';
            } else {
                hwBadge = '<span class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/50 border border-amber-600/50 text-amber-300 text-[9px] font-bold uppercase tracking-wider" title="Pending">\u{2699}\uFE0F Pending</span>';
            }
            const esc = (v) => this.escapeHtml(v === null || v === undefined || v === '' ? 'N/A' : v);
            const nicBadgeHtml = this.getNicSpeedBadge(m.nic_speed);
            const mismatchDesc = this.escapeHtml(m.hardware_mismatch_desc || 'Mismatch');
            const mismatchPill = isHwMismatch
                ? '<div class="mt-1 rounded border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 text-[9px] text-red-200 truncate" title="' + mismatchDesc + '">\u26A0\uFE0F ' + mismatchDesc + '</div>'
                : '';
            const detailArgs = JSON.stringify([m.pc_id]).split("'").join('&#39;');
            const baselineArgs = JSON.stringify([m.pc_id, this.escapeHtml(m.pc_kode)]).split("'").join('&#39;');
            return [
                '<article class="hardware-checker-card w-full min-w-0 overflow-hidden rounded border px-2.5 py-1.5 sm:px-3 sm:py-2 ', cardClass, '">',
                '<div class="flex items-center justify-between gap-1.5 min-w-0">',
                '<div class="flex items-center gap-1.5 min-w-0">',
                '<span class="font-bold text-neutral-100 font-mono text-xs truncate">', this.escapeHtml(m.pc_kode), '</span>',
                hwBadge,
                '</div>',
                '<div class="flex items-center gap-1 shrink-0">',
                '<button type="button" data-on-click="HardwareChecker.showDetailModal" data-on-click-args=\'', detailArgs, '\' id="btn-detail-mobile-', m.pc_id, '" class="px-1.5 py-1 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-[10px] font-bold rounded transition-colors inline-flex items-center gap-1" title="Lihat detail spesifikasi lengkap"><span>\u{1F50D}</span><span>Detail</span></button>',
                '<button type="button" data-on-click="HardwareChecker.registerBaseline" data-on-click-args=\'', baselineArgs, '\' class="remote-hide-action px-1.5 py-1 bg-neutral-100 hover:bg-white text-black text-[10px] font-bold rounded transition-colors inline-flex items-center gap-1" title="Perbarui baseline hardware resmi"><span>\u{1F504}</span><span>Baseline</span></button>',
                '</div>',
                '</div>',
                mismatchPill,
                '<div class="mt-1 flex items-center gap-1.5 min-w-0 whitespace-nowrap font-mono text-[10px] text-neutral-400">',
                '<span class="truncate min-w-0 flex-1 text-neutral-200" title="CPU: ', esc(m.cpu_name), ' | GPU: ', esc(m.gpu_name), ' | Motherboard: ', esc(m.motherboard), '">', esc(m.cpu_name), ' \u00B7 ', esc(m.gpu_name), ' \u00B7 ', esc(m.motherboard), '</span>',
                '<span class="shrink-0"><span class="text-neutral-500">RAM </span><span class="font-bold text-neutral-100">', this.escapeHtml(m.total_ram || '--'), '</span></span>',
                '<span class="shrink-0 inline-flex items-center gap-1"><span class="text-neutral-500">LAN</span>', nicBadgeHtml, '</span>',
                '<span class="shrink-0 text-neutral-500">', this.escapeHtml(formatSync(m)), '</span>',
                '</div>',
                '</article>'
            ].join('');
        },

        renderMobileGroup(name, count, index, cardsHtml) {
            const padTop = index > 0 ? ' pt-4' : '';
            return [
                '<section class="hardware-checker-mobile-group', padTop, '">',
                '<div class="inline-flex max-w-full flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] mb-2">',
                '<span class="text-xs font-black font-mono tracking-wider text-neutral-100 uppercase break-words">', this.escapeHtml(name), '</span>',
                '<span class="text-neutral-500 text-xs font-mono">&bull;</span>',
                '<span class="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider">', count, ' UNIT</span>',
                '</div>',
                '<div class="space-y-1.5">', cardsHtml, '</div>',
                '</section>'
            ].join('');
        }
    };

    window.__TM_HardwareCheckerParts.mobile = mobile;
})();
