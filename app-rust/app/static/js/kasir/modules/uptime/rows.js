(function () {
    window.__TM_UptimeParts = window.__TM_UptimeParts || {};
    const rows = {
    _renderDailyRow(item) {
        const onlineMin = Math.round(item.total_online_seconds / 60);
        const billingMin = Math.round(item.total_billing_seconds / 60);
        const idleMin = Math.max(0, onlineMin - billingMin);

        const utilization = item.utilisasi_persen;
        let badgeColor = 'text-red-400 bg-red-950/20 border-red-900/30';
        if (utilization >= 70.0) {
            badgeColor = 'text-emerald-400 bg-emerald-950/20 border-emerald-900/30';
        } else if (utilization >= 40.0) {
            badgeColor = 'text-amber-400 bg-amber-950/20 border-amber-900/30';
        }

        const grupWarna = item.grup_warna || '#888888';

        return `
            <tr class="hover:bg-[#171717]/30 transition-colors border-b border-[#1c1c1c] last:border-b-0">
                <td class="py-2 sm:py-2.5 px-2.5 sm:px-3 text-neutral-200">
                    <div class="flex items-center gap-2 min-w-0">
                        <div class="flex flex-col min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold font-mono text-neutral-100 text-xs sm:text-xs xl:text-sm">${item.pc_kode}</span>
                                <span class="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded inline-block w-fit" style="background-color: ${grupWarna}15; color: ${grupWarna}; border: 1px solid ${grupWarna}30;">${item.grup || 'Reguler'}</span>
                            </div>
                            <div class="md:hidden flex flex-col gap-0.5 mt-1 text-[10px] text-neutral-400 font-mono">
                                <div class="truncate max-w-[calc(100vw-145px)] md:max-w-none">
                                    <span class="text-neutral-500">Mulai:</span> <strong class="text-neutral-300">${item.first_seen_time || this.formatTimeOnly(item.first_seen)}</strong>
                                    <span class="text-neutral-600 mx-1">•</span>
                                    <span class="text-neutral-500">Akhir:</span> ${item.last_seen_time || this.formatTimeOnly(item.last_seen)}
                                </div>
                                <div class="truncate max-w-[calc(100vw-145px)] md:max-w-none">
                                    <span class="text-neutral-300 font-semibold">Online: ${Utils.formatMenit(onlineMin)}</span>
                                    <span class="text-neutral-600 mx-1">•</span>
                                    <span class="text-emerald-400 font-semibold">Bill: ${Utils.formatMenit(billingMin)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </td>
                <td class="hidden md:table-cell py-2 sm:py-2.5 px-2 sm:px-2.5 xl:px-4 text-neutral-300 font-mono whitespace-nowrap">
                    <div class="flex flex-col">
                        <span class="text-neutral-300 font-mono text-[10px] sm:text-xs">Mulai: <strong class="text-neutral-200">${item.first_seen_time || this.formatTimeOnly(item.first_seen)}</strong></span>
                        <span class="text-neutral-500 font-mono text-[10px] sm:text-xs mt-0.5">Akhir: ${item.last_seen_time || this.formatTimeOnly(item.last_seen)}</span>
                    </div>
                </td>
                <td class="hidden md:table-cell py-2 sm:py-2.5 px-2 sm:px-2.5 xl:px-4 text-neutral-300 font-mono whitespace-nowrap">
                    <div class="flex flex-col">
                        <span class="font-bold font-mono text-neutral-200 text-xs sm:text-xs xl:text-sm">Online: ${Utils.formatMenit(onlineMin)}</span>
                        <span class="text-[10px] sm:text-xs text-neutral-400 font-mono mt-0.5">
                            Billing: <strong class="text-emerald-400">${Utils.formatMenit(billingMin)}</strong> <span class="text-neutral-600">|</span> Idle: ${Utils.formatMenit(idleMin)}
                        </span>
                    </div>
                </td>
                <td class="py-2 sm:py-2.5 px-2.5 sm:px-3 xl:px-4 text-right md:text-center whitespace-nowrap shrink-0">
                    <div class="flex flex-col items-end md:items-center">
                        <span class="inline-block px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold border ${badgeColor}">
                            ${utilization}%
                        </span>
                        <span class="text-[9px] text-neutral-500 font-mono mt-0.5">
                            ${utilization >= 70 ? 'Tinggi' : (utilization >= 40 ? 'Sedang' : 'Rendah')}
                        </span>
                    </div>
                </td>
            </tr>
        `;
    },

    _renderRangeRow(item) {
        const onlineMin = Math.round(item.total_online_menit);
        const billingMin = Math.round(item.total_billing_menit);
        const idleMin = Math.max(0, onlineMin - billingMin);

        const avgOnlinePerHari = Math.round(onlineMin / (item.hari_aktif || 1));

        const utilization = item.utilisasi_persen;
        let badgeColor = 'text-red-400 bg-red-950/20 border-red-900/30';
        if (utilization >= 70.0) {
            badgeColor = 'text-emerald-400 bg-emerald-950/20 border-emerald-900/30';
        } else if (utilization >= 40.0) {
            badgeColor = 'text-amber-400 bg-amber-950/20 border-amber-900/30';
        }

        const grupWarna = item.grup_warna || '#888888';

        return `
            <tr class="hover:bg-[#171717]/30 transition-colors border-b border-[#1c1c1c] last:border-b-0">
                <td class="py-2 sm:py-2.5 px-2.5 sm:px-3 text-neutral-200">
                    <div class="flex items-center gap-2 min-w-0">
                        <div class="flex flex-col min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold font-mono text-neutral-100 text-xs sm:text-xs xl:text-sm">${item.pc_kode}</span>
                                <span class="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded inline-block w-fit" style="background-color: ${grupWarna}15; color: ${grupWarna}; border: 1px solid ${grupWarna}30;">${item.grup || 'Reguler'}</span>
                            </div>
                            <div class="md:hidden flex flex-col gap-0.5 mt-1 text-[10px] text-neutral-400 font-mono">
                                <div class="truncate max-w-[calc(100vw-145px)] md:max-w-none">
                                    <span class="text-neutral-500">Aktif:</span> <strong class="text-neutral-300">${item.hari_aktif} Hari</strong>
                                    <span class="text-neutral-600 mx-1">•</span>
                                    <span class="text-neutral-500">Rerata:</span> ${Utils.formatMenit(avgOnlinePerHari)}/hari
                                </div>
                                <div class="truncate max-w-[calc(100vw-145px)] md:max-w-none">
                                    <span class="text-neutral-300 font-semibold">Online: ${Utils.formatMenit(onlineMin)}</span>
                                    <span class="text-neutral-600 mx-1">•</span>
                                    <span class="text-emerald-400 font-semibold">Bill: ${Utils.formatMenit(billingMin)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </td>
                <td class="hidden md:table-cell py-2 sm:py-2.5 px-2 sm:px-2.5 xl:px-4 text-neutral-300 whitespace-nowrap">
                    <div class="flex flex-col">
                        <span class="text-neutral-200 font-semibold text-xs sm:text-xs xl:text-sm font-mono">${item.hari_aktif} Hari Aktif</span>
                        <span class="text-neutral-500 font-mono text-[10px] sm:text-xs mt-0.5">Rata-rata: ${Utils.formatMenit(avgOnlinePerHari)}/hari</span>
                    </div>
                </td>
                <td class="hidden md:table-cell py-2 sm:py-2.5 px-2 sm:px-2.5 xl:px-4 text-neutral-300 font-mono whitespace-nowrap">
                    <div class="flex flex-col">
                        <span class="font-bold font-mono text-neutral-200 text-xs sm:text-xs xl:text-sm">Online: ${Utils.formatMenit(onlineMin)}</span>
                        <span class="text-[10px] sm:text-xs text-neutral-400 font-mono mt-0.5">
                            Billing: <strong class="text-emerald-400">${Utils.formatMenit(billingMin)}</strong> <span class="text-neutral-600">|</span> Idle: ${Utils.formatMenit(idleMin)}
                        </span>
                    </div>
                </td>
                <td class="py-2 sm:py-2.5 px-2.5 sm:px-3 xl:px-4 text-right md:text-center whitespace-nowrap shrink-0">
                    <div class="flex flex-col items-end md:items-center">
                        <span class="inline-block px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold border ${badgeColor}">
                            ${utilization}%
                        </span>
                        <span class="text-[9px] text-neutral-500 font-mono mt-0.5">
                            ${utilization >= 70 ? 'Tinggi' : (utilization >= 40 ? 'Sedang' : 'Rendah')}
                        </span>
                    </div>
                </td>
            </tr>
        `;
    },

    updateKPIs(avgUtil, onlineText, billingText) {
        const kpiAvg = document.getElementById('uptime-kpi-avg-util');
        const kpiOnline = document.getElementById('uptime-kpi-total-online');
        const kpiBilling = document.getElementById('uptime-kpi-total-billing');
        
        if (kpiAvg) {
            kpiAvg.textContent = `${avgUtil}%`;
            kpiAvg.className = 'text-base sm:text-lg xl:text-xl font-extrabold mt-0.5 ' + 
                (avgUtil >= 70 ? 'text-emerald-400' : (avgUtil >= 40 ? 'text-amber-400' : 'text-red-400'));
        }
        if (kpiOnline) kpiOnline.textContent = onlineText || '—';
        if (kpiBilling) kpiBilling.textContent = billingText || '—';
    }
    };
    window.__TM_UptimeParts.rows = rows;
})();
