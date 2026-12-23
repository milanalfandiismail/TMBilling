(function () {
    window.__TM_MonitorRowBuilder = {
        buildRow(m, monitor) {
            const self = monitor;
                const cpuUsagePct = m.cpu_usage || 0;
                const cpuBar = `
                    <div class="flex items-center justify-center gap-1 sm:gap-1.5">
                        <span class="text-[10px] sm:text-xs xl:text-sm text-neutral-200 font-mono font-bold w-6 sm:w-9 text-right">${cpuUsagePct.toFixed(0)}%</span>
                        <div class="hidden sm:block w-8 sm:w-12 xl:w-16 bg-neutral-800 rounded-full h-1.5 overflow-hidden shrink-0">
                            <div class="bg-neutral-200 h-full" style="width: ${cpuUsagePct}%"></div>
                        </div>
                    </div>`;

                const cpuTempBadge = self.getCpuTempBadge(m.cpu_temp);
                const gpuTempBadge = self.getGpuTempBadge(m.gpu_temp);

                let netHtml = '<span class="text-neutral-600 font-mono text-[9px] sm:text-xs xl:text-sm whitespace-nowrap">-</span>';
                if (m.nic_speed) {
                    const speedText = String(m.nic_speed).replace(/\s+/g, ' ').trim();
                    const isGigabit = speedText.includes('Gbps') || speedText === '1000 Mbps';
                    if (isGigabit) {
                        netHtml = `<span class="px-1 sm:px-2 py-0.2 sm:py-0.5 rounded border border-[#262626] bg-[#121212] text-neutral-300 text-[8.5px] sm:text-xs xl:text-sm font-bold font-mono whitespace-nowrap inline-flex items-center justify-center shrink-0"><span class="sm:hidden">1G</span><span class="hidden sm:inline">1 Gbps</span></span>`;
                    } else {
                        netHtml = `<span class="px-1 sm:px-2 py-0.2 sm:py-0.5 rounded border border-red-950 bg-red-950/30 text-red-400 text-[8.5px] sm:text-xs xl:text-sm font-bold font-mono whitespace-nowrap inline-flex items-center justify-center shrink-0">${Utils.escapeHtml(speedText)}</span>`;
                    }
                }

                let formattedDate = Utils.formatWaktuTampil(m, 'last_update_display', 'last_update', 'OFFLINE');
                let updateClass = 'text-neutral-600';

                if (m.last_update_display || m.last_update) {
                    if (m.last_update_ts) {
                        const diffSecs = Math.abs((Date.now() - m.last_update_ts) / 1000);
                        if (diffSecs < 15) updateClass = 'text-neutral-200 font-bold';
                        else if (diffSecs < 60) updateClass = 'text-neutral-400 font-medium';
                        else updateClass = 'text-neutral-600';
                    }
                }

                const rowClass = 'hover:bg-[#0c0c0c] border-b border-[#1c1c1c] transition-colors';

                // === TABLE ROWS (1 Baris per PC di Semua Breakpoint: sm, md, lg, xl, 2xl) ===
                return `
                    <tr class="${rowClass}">
                        <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 whitespace-nowrap min-w-[38px] sm:min-w-[70px] xl:min-w-[120px]">
                            <span class="font-bold text-neutral-100 font-mono text-[11px] sm:text-sm xl:text-base">${Utils.escapeHtml(m.pc_kode)}</span>
                        </td>
                        <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 min-w-[55px] sm:min-w-[120px] max-w-[68px] sm:max-w-[220px]">
                            <div class="text-[10px] sm:text-xs xl:text-sm text-cyan-400 font-semibold truncate" title="${Utils.escapeHtml(m.cpu_name || '--')}">${Utils.escapeHtml(m.cpu_name || '--')}</div>
                            <div class="text-[9px] sm:text-[11px] xl:text-xs text-amber-400 font-semibold mt-0.5 truncate" title="${Utils.escapeHtml(m.gpu_name || '--')}">${Utils.escapeHtml(m.gpu_name || '--')}</div>
                            <!-- Active Window for < 2xl -->
                            <div class="hidden sm:flex 2xl:hidden text-[10px] xl:text-[11px] text-neutral-400 mt-0.5 truncate items-center gap-1" title="${Utils.escapeHtml(m.active_window || '--')}">
                                <span class="text-neutral-500">🪟</span> <span>${m.active_window && m.active_window !== 'Idle / None' ? Utils.escapeHtml(m.active_window) : '--'}</span>
                            </div>
                            ${m.motherboard ? `<div class="hidden xl:block text-[10px] text-neutral-600 mt-0.5 truncate" title="${Utils.escapeHtml(m.motherboard)}">${Utils.escapeHtml(m.motherboard)}</div>` : ''}
                        </td>
                        <!-- Separate Active Window column for ≥ 2xl -->
                        <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-left w-44 max-w-[180px]">
                            <div class="text-xs xl:text-sm text-neutral-400 font-medium truncate w-full" title="${Utils.escapeHtml(m.active_window || '--')}">${m.active_window && m.active_window !== 'Idle / None' ? Utils.escapeHtml(m.active_window) : '--'}</div>
                        </td>
                        <td class="px-0.5 sm:px-1.5 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 text-center w-12 sm:w-20 xl:w-28 whitespace-nowrap">
                            ${cpuBar}
                            <!-- Compact Suhu inside CPU cell on small screens (< md: sm) -->
                            <div class="md:hidden mt-0.5 sm:mt-1 flex items-center justify-center gap-0.5 sm:gap-1">
                                ${cpuTempBadge}
                                ${gpuTempBadge}
                            </div>
                        </td>
                        <!-- Suhu Combined for md, lg, xl (hidden on < md, separate on ≥ 2xl) -->
                        <td class="hidden md:table-cell 2xl:hidden px-1.5 xl:px-3 py-2 xl:py-3.5 text-center whitespace-nowrap w-16 xl:w-24">
                            <div class="flex flex-col items-center gap-1">
                                ${cpuTempBadge}
                                ${gpuTempBadge}
                            </div>
                        </td>
                        <!-- Separate Temps (≥ 2xl) -->
                        <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-center w-24 whitespace-nowrap">
                            ${cpuTempBadge}
                        </td>
                        <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-center w-24 whitespace-nowrap">
                            ${gpuTempBadge}
                        </td>
                        <!-- RAM & Net Combined (< 2xl: sm, md, lg, xl) -->
                        <td class="2xl:hidden px-0.5 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 text-center whitespace-nowrap w-10 sm:w-16 xl:w-24">
                            <div class="text-[10px] sm:text-xs xl:text-sm text-neutral-200 font-mono font-bold">${Utils.escapeHtml(m.total_ram || '--')}</div>
                            <div class="mt-0.5 sm:mt-1 flex items-center justify-center">${netHtml}</div>
                        </td>
                        <!-- Separate RAM & Net (≥ 2xl) -->
                        <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-center w-20 whitespace-nowrap">
                            <span class="text-xs xl:text-sm text-neutral-200 font-mono font-bold">${Utils.escapeHtml(m.total_ram || '--')}</span>
                        </td>
                        <td class="hidden 2xl:table-cell px-3 xl:px-4 py-3.5 text-center w-28 whitespace-nowrap">
                            ${netHtml}
                        </td>
                        <!-- Terakhir Aktif (visible ≥ lg: 1024px+) -->
                        <td class="hidden lg:table-cell px-2 xl:px-4 py-2 xl:py-3.5 text-right whitespace-nowrap min-w-[85px] xl:w-32">
                            <span class="text-[11px] xl:text-xs font-mono ${updateClass}">${Utils.escapeHtml(formattedDate)}</span>
                        </td>
                        <td class="px-0.5 sm:px-1.5 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 text-center w-8 sm:w-12 whitespace-nowrap">
                            <button  data-on-click="window.Monitor.deleteData" data-on-click-args='${JSON.stringify([m.id, m.pc_kode]).split("'").join("&#39;")}' 
                                    class="p-1 sm:p-1.5 rounded text-neutral-500 hover:text-red-400 hover:bg-[#121212] transition-all" 
                                    title="Hapus Data Sensor PC ${Utils.escapeHtml(m.pc_kode)} (Terakhir: ${Utils.escapeHtml(formattedDate)})">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </td>
                    </tr>`;
        }
    };
})();
