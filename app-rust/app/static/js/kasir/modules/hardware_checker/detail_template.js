(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const template = {
        buildModalContent(m, ctx) {
            const { hwBadge, alertHtml, renderRamPills, renderDiskPills, nicBadgeHtml, baselineSpecs, currentSpecs, baseRamModels, baseDiskModels, currRamModels, currDiskModels } = ctx;
            return `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg max-w-4xl lg:max-w-5xl xl:max-w-6xl w-[calc(100%-2rem)] mx-auto shadow-2xl flex flex-col max-h-[90vh]">
                <!-- Header -->
                <div class="flex items-center justify-between p-4 sm:p-5 border-b border-[#1c1c1c] shrink-0">
                    <div class="flex items-center gap-2.5 flex-wrap">
                        <span class="text-lg font-black text-neutral-100 font-mono tracking-wider">${this.escapeHtml(m.pc_kode)}</span>
                        <span class="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-[#171717] border border-[#262626] text-neutral-300 font-mono">
                            ${this.escapeHtml(m.pc_grup_nama || 'REGULER')}
                        </span>
                        ${hwBadge}
                    </div>
                    <button type="button"  data-on-click="Modal.closeModal" class="text-neutral-400 hover:text-neutral-200 p-1 rounded hover:bg-[#1c1c1c] transition-colors" title="Tutup Modal">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <!-- Body -->
                <div class="p-4 sm:p-5 lg:p-6 space-y-4 overflow-y-auto max-h-[75vh] scrollbar-thin">
                    ${alertHtml}

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                        <!-- Baseline Specs -->
                        <div class="p-4 bg-[#050505] border border-[#1c1c1c] rounded space-y-3">
                            <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2">
                                <span class="text-xs font-bold text-neutral-200 uppercase tracking-wider font-mono flex items-center gap-1.5">
                                    <span>🔒</span> Baseline Resmi
                                </span>
                                <span class="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-900/60 font-bold uppercase">
                                    ${baselineSpecs ? 'TERKUNCI' : 'KOSONG'}
                                </span>
                            </div>
                            ${baselineSpecs ? `
                                <ul class="text-xs space-y-2.5 font-mono text-neutral-400">
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Motherboard:</strong>
                                        <span class="text-emerald-300 select-all font-semibold">${this.escapeHtml(m.motherboard || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Serial Motherboard:</strong>
                                        <span class="text-neutral-200 select-all bg-[#0a0a0a] border border-[#1c1c1c] p-1.5 rounded">${this.escapeHtml(baselineSpecs.MotherboardSerial || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">CPU:</strong>
                                        <span class="text-neutral-300 font-semibold">${this.escapeHtml(m.cpu_name || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">CPU ID:</strong>
                                        <span class="text-neutral-200 select-all bg-[#0a0a0a] border border-[#1c1c1c] p-1.5 rounded">${this.escapeHtml(baselineSpecs.CpuId || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">GPU:</strong>
                                        <span class="text-neutral-300 font-semibold">${this.escapeHtml(m.gpu_name || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">GPU PNP ID:</strong>
                                        <span class="text-neutral-300 text-[11px] bg-[#0c0c0c] border border-[#1c1c1c] p-2 rounded block select-all break-all leading-normal">${this.escapeHtml(baselineSpecs.GpuPnpId || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Total RAM:</strong>
                                        <span class="text-neutral-100 font-bold select-all">${this.escapeHtml(m.total_ram || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">RAM Serials:</strong>
                                        <div class="flex flex-wrap">${renderRamPills(baselineSpecs.RamSerials, true)}</div>
                                    </li>
                                    ${baseRamModels.length > 0 ? `
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Model RAM:</strong>
                                        <div class="flex flex-wrap gap-1">
                                            ${baseRamModels.map(name => `<span class="inline-block bg-[#121212] text-purple-300 border border-purple-900/50 px-2 py-0.5 rounded font-mono text-[11px]">🏷️ ${this.escapeHtml(name)}</span>`).join('')}
                                        </div>
                                    </li>` : ''}
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Disk Serials:</strong>
                                        <div class="flex flex-wrap">${renderDiskPills(baselineSpecs.DiskSerials, true)}</div>
                                    </li>
                                    ${baseDiskModels.length > 0 ? `
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Model SSD/Disk:</strong>
                                        <div class="flex flex-wrap gap-1">
                                            ${baseDiskModels.map(name => `<span class="inline-block bg-[#121212] text-cyan-300 border border-cyan-900/50 px-2 py-0.5 rounded font-mono text-[11px]">💽 ${this.escapeHtml(name)}</span>`).join('')}
                                        </div>
                                    </li>` : ''}
                                    <li class="flex flex-col gap-0.5 pt-1 border-t border-[#1c1c1c]/60">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Network Adapter:</strong>
                                        <div class="mt-0.5">${nicBadgeHtml}</div>
                                    </li>
                                </ul>
                            ` : '<p class="text-xs text-neutral-500 italic">Belum ada baseline terdaftar.</p>'}
                        </div>

                        <!-- Live Telemetry Specs -->
                        <div class="p-4 bg-[#050505] border border-[#1c1c1c] rounded space-y-3">
                            <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2">
                                <span class="text-xs font-bold text-neutral-200 uppercase tracking-wider font-mono flex items-center gap-1.5">
                                    <span>🔍</span> Live Telemetry
                                </span>
                                <span class="text-[10px] font-mono text-blue-400 bg-blue-950/50 px-2 py-0.5 rounded border border-blue-900/60 font-bold uppercase">
                                    ${currentSpecs ? 'LIVE' : 'KOSONG'}
                                </span>
                            </div>
                            ${currentSpecs ? `
                                <ul class="text-xs space-y-2.5 font-mono text-neutral-400">
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Motherboard:</strong>
                                        <span class="text-emerald-300 select-all font-semibold">${this.escapeHtml(m.motherboard || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Serial Motherboard:</strong>
                                        <span class="text-neutral-200 select-all bg-[#0a0a0a] border border-[#1c1c1c] p-1.5 rounded">${this.escapeHtml(currentSpecs.MotherboardSerial || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">CPU:</strong>
                                        <span class="text-neutral-300 font-semibold">${this.escapeHtml(m.cpu_name || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">CPU ID:</strong>
                                        <span class="text-neutral-200 select-all bg-[#0a0a0a] border border-[#1c1c1c] p-1.5 rounded">${this.escapeHtml(currentSpecs.CpuId || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">GPU:</strong>
                                        <span class="text-neutral-300 font-semibold">${this.escapeHtml(m.gpu_name || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">GPU PNP ID:</strong>
                                        <span class="text-neutral-300 text-[11px] bg-[#0c0c0c] border border-[#1c1c1c] p-2 rounded block select-all break-all leading-normal">${this.escapeHtml(currentSpecs.GpuPnpId || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-0.5">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Total RAM:</strong>
                                        <span class="text-neutral-100 font-bold select-all">${this.escapeHtml(m.total_ram || 'N/A')}</span>
                                    </li>
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">RAM Serials:</strong>
                                        <div class="flex flex-wrap">${renderRamPills(currentSpecs.RamSerials, false)}</div>
                                    </li>
                                    ${currRamModels.length > 0 ? `
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Model RAM:</strong>
                                        <div class="flex flex-wrap gap-1">
                                            ${currRamModels.map(name => `<span class="inline-block bg-[#121212] text-purple-300 border border-purple-900/50 px-2 py-0.5 rounded font-mono text-[11px]">🏷️ ${this.escapeHtml(name)}</span>`).join('')}
                                        </div>
                                    </li>` : ''}
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Disk Serials:</strong>
                                        <div class="flex flex-wrap">${renderDiskPills(currentSpecs.DiskSerials, false)}</div>
                                    </li>
                                    ${currDiskModels.length > 0 ? `
                                    <li class="flex flex-col gap-1">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Model SSD/Disk:</strong>
                                        <div class="flex flex-wrap gap-1">
                                            ${currDiskModels.map(name => `<span class="inline-block bg-[#121212] text-cyan-300 border border-cyan-900/50 px-2 py-0.5 rounded font-mono text-[11px]">💽 ${this.escapeHtml(name)}</span>`).join('')}
                                        </div>
                                    </li>` : ''}
                                    <li class="flex flex-col gap-0.5 pt-1 border-t border-[#1c1c1c]/60">
                                        <strong class="text-neutral-500 uppercase text-[10px]">Network Adapter:</strong>
                                        <div class="mt-0.5">${nicBadgeHtml}</div>
                                    </li>
                                </ul>
                            ` : '<p class="text-xs text-neutral-500 italic">Belum ada telemetry terdeteksi.</p>'}
                        </div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="flex items-center justify-between p-4 sm:p-5 border-t border-[#1c1c1c] shrink-0 bg-[#080808]">
                    <div class="flex items-center gap-3 text-xs text-neutral-400 font-mono">
                        <span>Terakhir disinkronkan: <strong class="text-neutral-200">${this.escapeHtml(Utils.formatWaktuTampil(m, 'hardware_last_sync_display', 'hardware_last_sync', '') || Utils.formatWaktuTampil(m, 'last_update_display', 'last_update', 'Baru saja'))}</strong></span>
                        <span class="hidden sm:inline">&bull;</span>
                        <span class="hidden sm:inline">${nicBadgeHtml}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button"  data-on-click="Modal.closeModal"
                            class="px-4 py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-300 text-xs font-bold rounded transition-colors">
                            Tutup
                        </button>
                        <button type="button"  data-on-click="HardwareChecker.registerBaseline" data-on-click-args='${JSON.stringify([m.pc_id, this.escapeHtml(m.pc_kode), true]).split("'").join("&#39;")}'
                            class="remote-hide-action px-4 py-2 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow">
                            <span>🔄</span> Perbarui Baseline
                        </button>
                    </div>
                </div>
            </div>
        `;
        },
    };
    window.__TM_HardwareCheckerParts.template = template;
})();
