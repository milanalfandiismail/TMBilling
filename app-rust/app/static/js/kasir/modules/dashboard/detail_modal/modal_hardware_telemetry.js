/**
 * Dashboard Detail Modal - Hardware Live Telemetry Update Sub-module
 */
(function () {
    const hw = window.DashboardModalHardware = window.DashboardModalHardware || {};

    Object.assign(hw, {
    updateHardwareTelemetryInPlace(pcId, pcKode, hwData) {
        if (!hwData) return false;
        const lastUpdateEl = document.getElementById('modal-hw-last-update');
        const cpuUsageValEl = document.getElementById('modal-hw-cpu-usage-val');
        const cpuUsageBarEl = document.getElementById('modal-hw-cpu-usage-bar');
        const cpuTempEl = document.getElementById('modal-hw-cpu-temp-val');
        const gpuTempEl = document.getElementById('modal-hw-gpu-temp-val');
        const activeWinEl = document.getElementById('modal-hw-active-window-val');
        const lastSyncEl = document.getElementById('modal-hw-last-sync-val');
        const cctvHintEl = document.getElementById('modal-hw-cctv-hint');

        if (!lastUpdateEl || !cpuUsageValEl || !cpuUsageBarEl || !cpuTempEl || !gpuTempEl) {
            return false;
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

        lastUpdateEl.textContent = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', 'Baru saja');
        cpuUsageValEl.textContent = `${cpuUsage}%`;
        cpuUsageValEl.className = `text-base lg:max-xl:text-xl xl:text-2xl 2xl:text-3xl font-black font-mono ${cpuLoadTextColor} mt-0.5`;
        cpuUsageBarEl.className = `${cpuBarColor} h-full rounded-full transition-all duration-300`;
        cpuUsageBarEl.style.width = `${Math.min(100, Math.max(0, cpuUsage))}%`;
        cpuTempEl.innerHTML = this.getHwTempBadge(hwData.cpu_temp);
        gpuTempEl.innerHTML = this.getHwTempBadge(hwData.gpu_temp);

        if (activeWinEl) {
            const winTitle = hwData.active_window || '-';
            activeWinEl.textContent = `🪟 ${winTitle}`;
            activeWinEl.setAttribute('title', winTitle);
        }
        if (lastSyncEl) {
            lastSyncEl.textContent = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', '') || Utils.formatWaktuTampil(hwData, 'hardware_last_sync_display', 'hardware_last_sync', '-');
        }
        if (cctvHintEl) {
            const cctvHintText = Utils.formatWaktuTampil(hwData, 'last_update_display', 'last_update', '') || Utils.formatWaktuTampil(hwData, 'hardware_last_sync_display', 'hardware_last_sync', 'Waktu PC Mati');
            cctvHintEl.textContent = `> ${cctvHintText}`;
        }
        return true;
    },
    });
})();
