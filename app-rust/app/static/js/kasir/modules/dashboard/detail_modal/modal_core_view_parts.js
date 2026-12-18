(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    ns.topHtml = function (pc, isOnline, sesi, isAfk, isSystemMode, isAdminMode, actionButtonsHtml) {
        return `
            <div id="pc-detail-modal-card" class="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-md md:max-w-3xl lg:max-w-5xl xl:max-w-6xl 2xl:max-w-[1500px] max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl transition-all duration-300">
                <div class="px-5 md:px-6 py-3.5 md:py-4 border-b border-[#2a2a2a] flex items-center justify-between shrink-0">
                    <div>
                        <div class="flex items-center gap-2">
                            <h3 class="text-xs md:text-sm lg:text-base font-bold text-neutral-100 tracking-wide font-mono">${Utils.escapeHtml(pc.kode)}</h3>
                            <div id="pc-detail-modal-mode-badge" class="inline-flex items-center">
                                ${isAfk ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded">🔒 AFK / Istirahat</span>' : (isSystemMode ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded">SYSTEM MODE</span>' : (isAdminMode ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded">ADMIN MODE</span>' : ''))}
                            </div>
                        </div>
                        <div class="flex items-center gap-2 mt-0.5">
                            <span class="text-[10px] lg:text-xs font-bold text-neutral-400 uppercase font-mono">${Utils.escapeHtml(pc.grup)}</span>
                            <span class="text-[9px] lg:text-xs text-neutral-600 font-mono">${Utils.escapeHtml(pc.ip_address)}</span>
                        </div>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-8 h-8 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-lg leading-none">&times;</button>
                </div>

                <div id="modal-view-container" class="flex-1 min-h-0 overflow-y-auto flex flex-col scrollbar-thin">
                    <div id="view-action-menu" class="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 overflow-y-auto scrollbar-thin">
                        <!-- Left Column: Action Buttons -->
                        <div class="col-span-full lg:col-span-7 xl:col-span-5 2xl:col-span-5 space-y-2.5 flex flex-col justify-start">
                            <div class="text-[10px] lg:text-xs text-neutral-400 uppercase font-bold tracking-wider font-mono">Aksi & Kontrol PC</div>
                            <div id="modal-action-buttons-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 md:gap-3">
                                ${actionButtonsHtml}
                            </div>
                        </div>

                        <!-- Right Column: Screenshot Preview -->
                        <div class="remote-hide-action lg:col-span-5 xl:col-span-7 2xl:col-span-7 flex flex-col space-y-2.5">
                            <div class="text-[10px] lg:text-xs text-neutral-400 uppercase font-bold tracking-wider font-mono">Tangkapan Layar Client</div>
                            <div id="screenshot-preview-container" class="p-3.5 bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg flex-1 flex flex-col justify-between">
                                <div class="flex items-center justify-between mb-2 shrink-0">
                                    <span class="text-[10px] lg:text-xs font-bold text-neutral-400 uppercase tracking-wider font-mono">Waktu Pengambilan</span>
                                    <span id="screenshot-time" class="text-[9px] lg:text-xs text-neutral-500 font-mono">
                                        ${pc.screenshot_time ? Utils.escapeHtml(pc.screenshot_time) : 'BELUM DIAMBIL'}
                                    </span>
                                </div>
                                <div class="relative w-full aspect-video rounded-lg overflow-hidden border border-[#1a1a1a] bg-black flex items-center justify-center group flex-1">
                                    <img id="screenshot-img" src="${Utils.escapeHtml(pc.screenshot_url && window.API ? API.resolveMediaUrl(pc.screenshot_url) + '?t=' + Date.now() : (pc.screenshot_url ? pc.screenshot_url + '?t=' + Date.now() : ''))}"
                                        class="w-full h-full object-contain cursor-pointer transition-opacity duration-200 hover:opacity-90 ${pc.screenshot_url ? '' : 'hidden'}" 
                                         data-on-click="DashboardDetailModal.viewFullscreen" data-on-click-el />
                                    <div id="screenshot-placeholder" class="text-neutral-600 text-xs lg:text-sm font-mono ${pc.screenshot_url ? 'hidden' : ''}">Tidak ada gambar</div>
                                    <div id="screenshot-fullscreen-hint" class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${pc.screenshot_url ? '' : 'hidden'}">
                                        <div class="bg-black/80 px-3 py-1.5 rounded-lg flex items-center gap-2">
                                            <svg class="w-4 h-4 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>
                                            <span class="text-[10px] lg:text-xs font-bold text-white/80 uppercase tracking-wider">Fullscreen</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div id="view-process-list" class="hidden flex-1 flex flex-col overflow-hidden">
                        <div class="px-5 md:px-6 py-3 border-b border-[#1c1c1c] flex items-center justify-between shrink-0">
                            <button  data-on-click="DashboardProcessMonitor.backToMenu" class="text-xs lg:text-sm text-neutral-400 hover:text-neutral-200 font-bold transition-colors flex items-center gap-1.5">&larr; Kembali</button>
                            <span id="modal-pc-count" class="text-xs lg:text-sm text-neutral-400 font-mono font-bold">0 PROSES</span>
                        </div>
                        <div class="px-5 md:px-6 py-2.5 border-b border-[#1c1c1c] bg-[#0a0a0a] flex items-center shrink-0">
                            <div class="relative w-full">
                                <input type="text" id="input-search-processes" placeholder="Cari nama proses (contoh: chrome, valo)..." class="w-full bg-[#141414] border border-[#2a2a2a] rounded-lg pl-9 pr-3 py-2 text-xs lg:text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 font-mono" />
                                <svg class="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                            </div>
                        </div>
                        <div class="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-4">
                            <div id="modal-process-list" class="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                                ${typeof DashboardProcessMonitor !== 'undefined' && typeof DashboardProcessMonitor.renderSkeleton === 'function' ? DashboardProcessMonitor.renderSkeleton(8) : '<div class="col-span-full py-12 text-center text-neutral-500 text-xs lg:text-sm font-mono">Memuat...</div>'}
                            </div>
                        </div>
                        <div class="p-3.5 md:p-4 border-t border-[#2a2a2a] flex justify-end shrink-0 bg-[#0c0c0c]">
                            <button id="btn-refresh-processes"  data-on-click="DashboardProcessMonitor.loadProcesses" data-on-click-args='${JSON.stringify([pc.id, true]).split("'").join("&#39;")}' class="px-4 py-2 bg-neutral-100 hover:bg-white text-black text-xs lg:text-sm font-bold rounded-lg transition-colors">Segarkan</button>
                        </div>
                    </div>

                    `;
    };

    ns.footerHtml = function (pc) {
        return `<div id="view-hardware-specs" class="hidden flex-1 flex flex-col overflow-hidden">
                        <div class="px-5 md:px-6 py-3 border-b border-[#1c1c1c] flex items-center justify-between shrink-0 bg-[#0c0c0c]">
                            <button  data-on-click="DashboardDetailModal.backFromHardware" class="text-xs lg:max-xl:text-sm xl:text-base text-neutral-400 hover:text-neutral-200 font-bold transition-colors flex items-center gap-1.5 font-mono">
                                &larr; Kembali
                            </button>
                            <div id="modal-hw-header-status" class="flex items-center gap-2">
                                <span class="text-xs lg:max-xl:text-sm xl:text-base text-neutral-400 font-mono font-bold">HARDWARE MONITOR</span>
                            </div>
                        </div>
                        <div class="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-4 md:p-6" id="modal-hw-scroll-container">
                            <div id="modal-hw-content" class="space-y-4">
                                ${typeof Skeleton !== 'undefined' && typeof Skeleton.hardwareDetailView === 'function' ? Skeleton.hardwareDetailView() : '<div class="py-16 text-center text-neutral-500 text-xs lg:max-xl:text-sm xl:text-base font-mono">Memuat data hardware...</div>'}
                            </div>
                        </div>
                        <div class="p-3.5 md:p-4 border-t border-[#2a2a2a] flex items-center justify-between shrink-0 bg-[#0c0c0c]">
                            <button id="btn-hw-update-baseline"  data-on-click="DashboardDetailModal.registerBaselineFromModal" data-on-click-args='${JSON.stringify([pc.id, pc.kode]).split("'").join("&#39;")}' class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded-lg transition-colors flex items-center gap-1.5 font-mono">
                                <span>🔄</span> Update Baseline
                            </button>
                            <button id="btn-hw-refresh"  data-on-click="DashboardDetailModal.loadHardwareData" data-on-click-args='${JSON.stringify([pc.id, pc.kode]).split("'").join("&#39;")}' class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-100 hover:bg-white text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded-lg transition-colors font-mono">
                                Segarkan Data
                            </button>
                        </div>
                    </div>
                </div>

                <div id="modal-card-main-footer" class="p-3.5 md:p-4 border-t border-[#2a2a2a] flex justify-end shrink-0 bg-[#0c0c0c]">
                    <button  data-on-click="Modal.closeModal" class="px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] hover:bg-[#222] text-neutral-400 text-xs lg:text-base font-bold rounded-lg transition-colors">Tutup</button>
                </div>
            </div>
        `;
    };
})();
