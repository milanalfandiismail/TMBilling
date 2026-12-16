// app/static/js/kasir/modules/laporan/laporan_breakdown.js
(function () {
    window.__TM_LaporanParts = window.__TM_LaporanParts || {};
    window.__TM_LaporanParts.breakdown = {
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
                    const refund = d.refund || 0;
                    let colorClass = 'text-sky-400';
                    if (mLower === 'tunai') colorClass = 'text-amber-400';
                    else if (mLower === 'qris') colorClass = 'text-emerald-400';

                    return `
                        <div class="inline-flex flex-wrap items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded bg-[#111] border border-[#262626] text-[11px] sm:text-xs 2xl:text-sm font-mono min-w-0">
                            <span class="${colorClass} font-sans font-bold">${Utils.escapeHtml(method)}</span>
                            <span class="text-neutral-100 font-bold">${Utils.formatRupiah(d.gross != null ? d.gross : (d.total || 0))}</span>
                            <span class="text-neutral-500 text-[10px] sm:text-[11px] xl:text-xs">(${d.count})</span>
                            ${refund > 0 ? `<span class="text-[9px] sm:text-[10px] 2xl:text-xs text-neutral-500 font-sans">| Refund</span><span class="text-rose-400 font-bold whitespace-nowrap">${Utils.formatRupiah(refund)}</span><span class="text-neutral-500 text-[10px] sm:text-[11px] xl:text-xs">(${d.refund_count || 0})</span>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },
    };
})();
