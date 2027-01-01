(function () {
    const parts = window.__DashboardModalHardwareRenderParts = window.__DashboardModalHardwareRenderParts || {};

    parts.buildTopCards = function (args) {
        const { alertBannerHtml, escapeHtml, hwData, cpuLoadTextColor, cpuBarColor, cpuUsage, pcKode } = args;
        const lastUpdateText = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', 'Baru saja');
        const lastSyncText = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', '') || Utils.formatWaktuTampil(hwData, 'hardware_last_sync_display', 'hardware_last_sync', '-');
        const cctvHintText = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', '') || Utils.formatWaktuTampil(hwData, 'hardware_last_sync_display', 'hardware_last_sync', 'Waktu PC Mati');
        return `
            <div class="space-y-4 md:space-y-5">
                ${alertBannerHtml}

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
                    <!-- Card 1: Telemetri Real-Time -->
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl flex flex-col justify-between space-y-3">
                        <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2.5">
                            <span class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider font-mono flex items-center gap-2">
                                <span>⚡</span> Telemetri Real-Time
                            </span>
                            <span class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 font-mono" id="modal-hw-last-update">${escapeHtml(lastUpdateText)}</span>
                        </div>

                        <div class="grid grid-cols-3 gap-2.5">
                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg flex flex-col justify-between">
                                <div class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono uppercase font-bold tracking-wider">CPU Load</div>
                                <div id="modal-hw-cpu-usage-val" class="text-base lg:max-xl:text-xl xl:text-2xl 2xl:text-3xl font-black font-mono ${cpuLoadTextColor} mt-0.5">${cpuUsage}%</div>
                                <div class="w-full bg-[#181818] h-1.5 lg:max-xl:h-2 xl:h-2 rounded-full overflow-hidden mt-1.5">
                                    <div id="modal-hw-cpu-usage-bar" class="${cpuBarColor} h-full rounded-full transition-all duration-300" style="width: ${Math.min(100, Math.max(0, cpuUsage))}%"></div>
                                </div>
                            </div>

                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg flex flex-col justify-between">
                                <div class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono uppercase font-bold tracking-wider">Suhu CPU</div>
                                <div id="modal-hw-cpu-temp-val" class="mt-1">${this.getHwTempBadge(hwData.cpu_temp)}</div>
                            </div>

                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg flex flex-col justify-between">
                                <div class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono uppercase font-bold tracking-wider">Suhu GPU</div>
                                <div id="modal-hw-gpu-temp-val" class="mt-1">${this.getHwTempBadge(hwData.gpu_temp)}</div>
                            </div>
                        </div>

                        <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg font-mono space-y-1.5">
                            <div class="flex items-center justify-between text-[10px] lg:max-xl:text-xs xl:text-sm">
                                <span class="text-neutral-500 font-semibold uppercase tracking-wider">Jendela Aktif:</span>
                                <span id="modal-hw-active-window-val" class="text-xs lg:max-xl:text-xs xl:text-base text-sky-300 font-semibold truncate max-w-[200px] sm:max-w-[280px] lg:max-w-[240px] xl:max-w-[320px]" title="${escapeHtml(hwData.active_window || '-')}">🪟 ${escapeHtml(hwData.active_window || '-')}</span>
                            </div>
                            <div class="flex items-center justify-between text-[10px] lg:max-xl:text-xs xl:text-sm">
                                <span class="text-neutral-500 font-semibold uppercase tracking-wider">Terakhir PC Aktif / Sinkron:</span>
                                <span id="modal-hw-last-sync-val" class="text-xs lg:max-xl:text-xs xl:text-base text-neutral-300 font-bold font-mono">${escapeHtml(lastSyncText)}</span>
                            </div>
                            <div class="pt-1.5 border-t border-[#181818] text-[9px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 flex items-start gap-1 leading-snug">
                                <span class="shrink-0">💡</span>
                                <span>Jika PC tidak dapat menyala/booting (indikasi RAM/komponen dilepas), cek CCTV mulai: <strong id="modal-hw-cctv-hint" class="text-amber-300">&gt; ${escapeHtml(cctvHintText)}</strong></span>
                            </div>
                        </div>
                    </div>

                    <!-- Card 2: Komponen Utama -->
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl flex flex-col justify-between space-y-3">
                        <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2.5">
                            <span class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider font-mono flex items-center gap-2">
                                <span>⚙️</span> Komponen Utama
                            </span>
                            <span class="text-xs lg:max-xl:text-sm xl:text-base font-mono font-bold text-neutral-400 uppercase tracking-wider">${escapeHtml(hwData.pc_kode || pcKode)}</span>
                        </div>

                        <div class="space-y-2 font-mono">
                            <div class="flex items-center justify-between gap-2 border-b border-[#181818] pb-1.5">
                                <span class="text-[10px] text-neutral-500 uppercase">CPU</span>
                                <span class="text-xs text-neutral-200 text-right break-words">${escapeHtml(hwData.cpu_name || '-')}</span>
                            </div>
                            <div class="flex items-center justify-between gap-2 border-b border-[#181818] pb-1.5">
                                <span class="text-[10px] text-neutral-500 uppercase">GPU</span>
                                <span class="text-xs text-neutral-200 text-right break-words">${escapeHtml(hwData.gpu_name || '-')}</span>
                            </div>
                            <div class="flex items-center justify-between gap-2 border-b border-[#181818] pb-1.5">
                                <span class="text-[10px] text-neutral-500 uppercase">Motherboard</span>
                                <span class="text-xs text-neutral-200 text-right break-words">${escapeHtml(hwData.motherboard || hwData.motherboard_name || '-')}</span>
                            </div>
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[10px] text-neutral-500 uppercase">Serial</span>
                                <span class="text-xs text-neutral-200 text-right break-words">${escapeHtml(hwData.serial_number || hwData.serial || '-')}</span>
                            </div>
                        </div>
                    </div>
                </div>

`;
    };
})();
