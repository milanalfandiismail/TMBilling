Object.assign(window.DashboardModalHardware, {
    renderHardwareView(pcId, pcKode, hwData) {
        const contentEl = document.getElementById('modal-hw-content');
        const statusEl = document.getElementById('modal-hw-header-status');
        if (!contentEl) return;

        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (statusEl) {
            statusEl.innerHTML = this.getHwStatusBadge(hwData);
        }

        if (!hwData) {
            contentEl.innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-neutral-500 gap-2 text-center p-6 border border-dashed border-[#222] rounded-xl bg-[#0a0a0a]">
                    <div class="w-12 h-12 rounded-xl bg-[#141414] border border-[#222] flex items-center justify-center text-xl mb-1">🖥️</div>
                    <p class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider font-mono">Belum Ada Data Telemetri</p>
                    <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 max-w-md">PC ${escapeHtml(pcKode)} belum mengirimkan log hardware atau agent Hardware Monitor belum aktif di client.</p>
                </div>
            `;
            return;
        }

        const isHwMismatch = hwData.hardware_mismatch === true;
        let baselineSpecs = null;
        let currentSpecs = null;

        try {
            if (hwData.hardware_baseline) {
                baselineSpecs = typeof hwData.hardware_baseline === 'string' ? JSON.parse(hwData.hardware_baseline) : hwData.hardware_baseline;
            }
            if (hwData.hardware_current_specs) {
                currentSpecs = typeof hwData.hardware_current_specs === 'string' ? JSON.parse(hwData.hardware_current_specs) : hwData.hardware_current_specs;
            }
        } catch (e) {
            console.error('[DashboardDetailModal] Parse specs error:', e);
        }

        let alertBannerHtml = '';
        if (isHwMismatch) {
            const cctvWindowDisplay = hwData.hardware_cctv_window_display || hwData.hardware_cctv_window || `${Utils.formatWaktuTampil(hwData, 'hardware_mismatch_time_display', 'hardware_mismatch_time', '--:--')} (saat booting)`;
            alertBannerHtml += `
                <div class="p-3.5 sm:p-4 bg-red-950/30 border border-red-500/40 rounded-xl text-xs lg:max-xl:text-xs xl:text-sm text-red-200 space-y-2 shadow-lg shadow-red-950/30 min-w-0 w-full">
                    <div class="flex items-center justify-between min-w-0">
                        <div class="flex items-center gap-2 font-bold text-red-400 min-w-0">
                            <span class="text-base shrink-0">🚨</span>
                            <span class="text-xs lg:max-xl:text-base xl:text-lg uppercase tracking-wider font-mono truncate">DETEKSI PERUBAHAN HARDWARE INTERNAL:</span>
                        </div>
                        <span class="px-2 py-0.5 rounded bg-red-900/80 border border-red-500 text-red-100 text-[10px] lg:max-xl:text-xs xl:text-xs font-black uppercase tracking-wider font-mono shrink-0">
                            MISMATCH
                        </span>
                    </div>
                    <p class="font-mono text-xs lg:max-xl:text-xs xl:text-sm pl-2.5 border-l-2 border-red-500 bg-red-950/50 p-2.5 rounded text-red-200 leading-relaxed break-all min-w-0 w-full">
                        ${escapeHtml(hwData.hardware_mismatch_desc || 'Terdeteksi komponen fisik PC tidak cocok dengan baseline yang telah diverifikasi.')}
                    </p>
                    <div class="text-[11px] lg:max-xl:text-xs xl:text-sm text-neutral-400 flex flex-wrap items-center gap-1.5 min-w-0 pt-1">
                        <span>🎥</span>
                        <strong class="text-neutral-300 uppercase shrink-0">Rentang Waktu Estimasi (Referensi CCTV):</strong>
                        <span class="font-mono font-bold text-red-300 break-all min-w-0">${escapeHtml(cctvWindowDisplay)}</span>
                    </div>
                </div>
            `;
        }

        const cpuUsage = typeof hwData.cpu_usage === 'number' ? hwData.cpu_usage : (parseInt(hwData.cpu_usage, 10) || 0);
        let cpuLoadTextColor = 'text-cyan-400';
        let cpuBarColor = 'bg-cyan-500';
        if (cpuUsage >= 80) {
            cpuLoadTextColor = 'text-red-400';
            cpuBarColor = 'bg-red-500';
        } else if (cpuUsage >= 50) {
            cpuLoadTextColor = 'text-amber-400';
            cpuBarColor = 'bg-amber-500';
        }

        // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
        const parts = window.__DashboardModalHardwareRenderParts || {};
        contentEl.innerHTML = parts.buildTopCards.call(this, { alertBannerHtml, escapeHtml, hwData, cpuLoadTextColor, cpuBarColor, cpuUsage, pcKode })
            + parts.buildSpecsMatrix.call(this, { baselineSpecs, currentSpecs, hwData, escapeHtml, pcKode })
            + parts.buildBaselineButton({ pcId, pcKode, escapeHtml });
    },

    registerBaselineFromModal(pcId, pcKode) {
        const parts = window.__DashboardModalHardwareRenderParts || {};
        return parts.registerBaselineFromModal.call(this, pcId, pcKode);
    },

    syncLive(pcList) {
        const parts = window.__DashboardModalHardwareRenderParts || {};
        return parts.syncLive.call(this, pcList);
    }

});
