(function () {
    const parts = window.__DashboardModalHardwareRenderParts = window.__DashboardModalHardwareRenderParts || {};

    parts.buildSpecsMatrix = function (args) {
        const { baselineSpecs, currentSpecs, hwData, escapeHtml, pcKode } = args;
        return `                <!-- Split Matrix: Baseline Terkunci vs Terdeteksi Saat Ini -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5 min-w-0">
                    <!-- Card 4: Baseline Terkunci -->
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
                        <div class="min-w-0 w-full">
                            <div class="flex flex-wrap items-center border-b border-[#1c1c1c] pb-2.5 min-w-0 mb-3 gap-x-2 gap-y-1 min-h-[52px]">
                                <span class="text-xs font-bold text-neutral-300 uppercase tracking-wider font-mono flex items-center gap-1.5 flex-1 min-w-0">
                                    <span>🔒</span> Baseline Resmi (Terkunci)
                                </span>
                                <span class="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-900/60 font-bold uppercase tracking-wider shrink-0">
                                    ${baselineSpecs ? 'TERDAFTAR' : 'KOSONG'}
                                </span>
                            </div>

                            ${baselineSpecs ? `
                                <div class="space-y-3 font-mono min-w-0 w-full">
                                    <div class="min-w-0 w-full">
                                        <span class="text-[9px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 uppercase font-bold tracking-wider block mb-1.5">🛠️ Komponen Internal:</span>
                                        <ul class="text-xs lg:max-xl:text-xs xl:text-sm space-y-2 font-mono text-neutral-400 min-w-0 w-full">
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Mobo Model:</strong>
                                                <span class="break-all text-emerald-300 min-w-0">${escapeHtml(baselineSpecs.Motherboard || baselineSpecs.MotherboardName || hwData.motherboard || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Mobo Serial:</strong>
                                                <span class="break-all text-neutral-300 min-w-0">${escapeHtml(baselineSpecs.MotherboardSerial || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">CPU ID:</strong>
                                                <span class="break-all text-neutral-300 min-w-0">${escapeHtml(baselineSpecs.CpuId || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-col gap-1 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">GPU PNP:</strong>
                                                <span class="break-all text-neutral-300 font-mono text-[10px] sm:text-[11px] lg:max-xl:text-[11px] xl:text-xs bg-[#070707] border border-[#181818] p-2 rounded block w-full select-all leading-relaxed min-w-0 overflow-hidden" title="${escapeHtml(baselineSpecs.GpuPnpId || 'N/A')}">${escapeHtml(baselineSpecs.GpuPnpId || 'N/A')}</span>
                                            </li>
                                            <li class="min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">RAM Serials:</strong>
                                                <div class="pt-1 min-w-0">
                                                    ${this.renderRamPills(baselineSpecs.RamSerials, true, baselineSpecs)}
                                                </div>
                                            </li>
                                            <li class="min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Disks:</strong>
                                                <div class="pt-1 min-w-0">
                                                    ${this.renderDiskPills(baselineSpecs.DiskSerials, true, baselineSpecs)}
                                                </div>
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            ` : `
                                <div class="py-10 text-center text-neutral-500 font-mono text-xs lg:max-xl:text-sm xl:text-base">
                                    <p>Belum ada baseline terdaftar.</p>
                                    <p class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-600 mt-1">Klik tombol <b>Update Baseline</b> di bawah untuk mendaftarkan spesifikasi resmi.</p>
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Card 5: Terdeteksi Saat Ini -->
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
                        <div class="min-w-0 w-full">
                            <div class="flex flex-wrap items-center border-b border-[#1c1c1c] pb-2.5 min-w-0 mb-3 gap-x-2 gap-y-1 min-h-[52px]">
                                <span class="text-xs font-bold text-neutral-300 uppercase tracking-wider font-mono flex items-center gap-1.5 flex-1 min-w-0">
                                    <span>🔍</span> Terdeteksi Saat Ini (Live Telemetry)
                                </span>
                                <span class="text-[10px] font-mono text-blue-400 bg-blue-950/50 px-2 py-0.5 rounded border border-blue-900/60 font-bold uppercase tracking-wider shrink-0">
                                    ${currentSpecs ? 'LIVE SPECS' : 'KOSONG'}
                                </span>
                            </div>

                            ${currentSpecs ? `
                                <div class="space-y-3 font-mono min-w-0 w-full">
                                    <div class="min-w-0 w-full">
                                        <span class="text-[9px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 uppercase font-bold tracking-wider block mb-1.5">🛠️ Komponen Internal:</span>
                                        <ul class="text-xs lg:max-xl:text-xs xl:text-sm space-y-2 font-mono text-neutral-400 min-w-0 w-full">
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Mobo Model:</strong>
                                                <span class="break-all text-emerald-300 min-w-0">${escapeHtml(currentSpecs.Motherboard || currentSpecs.MotherboardName || hwData.motherboard || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Mobo Serial:</strong>
                                                <span class="break-all text-neutral-300 min-w-0">${escapeHtml(currentSpecs.MotherboardSerial || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-wrap items-baseline gap-1.5 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">CPU ID:</strong>
                                                <span class="break-all text-neutral-300 min-w-0">${escapeHtml(currentSpecs.CpuId || 'N/A')}</span>
                                            </li>
                                            <li class="flex flex-col gap-1 min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">GPU PNP:</strong>
                                                <span class="break-all text-neutral-300 font-mono text-[10px] sm:text-[11px] lg:max-xl:text-[11px] xl:text-xs bg-[#070707] border border-[#181818] p-2 rounded block w-full select-all leading-relaxed min-w-0 overflow-hidden" title="${escapeHtml(currentSpecs.GpuPnpId || 'N/A')}">${escapeHtml(currentSpecs.GpuPnpId || 'N/A')}</span>
                                            </li>
                                            <li class="min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">RAM Serials:</strong>
                                                <div class="pt-1 min-w-0">
                                                    ${this.renderRamPills(currentSpecs.RamSerials, false, baselineSpecs)}
                                                </div>
                                            </li>
                                            <li class="min-w-0 w-full">
                                                <strong class="text-neutral-500 shrink-0">Disks:</strong>
                                                <div class="pt-1 min-w-0">
                                                    ${this.renderDiskPills(currentSpecs.DiskSerials, false, baselineSpecs)}
                                                </div>
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            ` : `
                                <div class="py-10 text-center text-neutral-500 font-mono text-xs lg:max-xl:text-sm xl:text-base">
                                    <p>Belum ada data komponen live terdeteksi.</p>
                                </div>
                            `}
                        </div>
                    </div>
                </div>

`;
    };
})();
