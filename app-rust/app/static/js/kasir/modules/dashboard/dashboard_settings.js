// app/static/js/kasir/modules/dashboard/dashboard_settings.js

(function () {
    window.__TM_DashboardParts = window.__TM_DashboardParts || {};
    Object.assign(window.__TM_DashboardParts, {
    closeSettingsModal() {
        if (typeof Modal !== 'undefined' && Modal.closeModal) {
            Modal.closeModal();
        }
    },

    toggleNicDropDetection(enabled) {
        localStorage.setItem('dashboard_nic_drop_detection', enabled ? 'true' : 'false');
        if (this.lastData) {
            this._render(this.lastData);
        }
        if (typeof Toast !== 'undefined') {
            Toast.success(enabled ? 'Deteksi LAN Drop diaktifkan' : 'Deteksi LAN Drop dinonaktifkan');
        }
    },

    getRefreshInterval() {
        try {
            const val = parseInt(localStorage.getItem('dashboard_refresh_interval'), 10);
            return (!isNaN(val) && val >= 1000) ? val : 1000;
        } catch (e) {
            return 1000;
        }
    },

    setPollingInterval(intervalMs) {
        try {
            localStorage.setItem('dashboard_refresh_interval', String(intervalMs));
        } catch (e) {
            console.error('[Dashboard] Error saving interval:', e);
        }
        this._updatePollingButtonUI(intervalMs);
        if (typeof App !== 'undefined' && App.restartDashboardPolling) {
            App.restartDashboardPolling();
        }
        if (typeof Toast !== 'undefined') {
            Toast.success(`Interval dashboard diset ke ${intervalMs / 1000} detik`);
        }
    },

    _updatePollingButtonUI(activeMs) {
        [1000, 2000, 3000, 5000].forEach(ms => {
            const btn = document.getElementById(`btn-poll-${ms}`);
            if (btn) {
                if (ms === activeMs) {
                    btn.className = "px-3 sm:px-3.5 py-2.5 sm:py-3 rounded border text-xs sm:text-sm lg:max-xl:text-xs xl:text-base font-semibold transition-all text-center flex flex-col items-center justify-center gap-0.5 border-emerald-500/60 bg-emerald-500/10 text-emerald-300 shadow-md shadow-emerald-950/20";
                } else {
                    btn.className = "px-3 sm:px-3.5 py-2.5 sm:py-3 rounded border text-xs sm:text-sm lg:max-xl:text-xs xl:text-base font-semibold transition-all text-center flex flex-col items-center justify-center gap-0.5 border-[#1c1c1c] bg-[#141414] text-neutral-400 hover:border-neutral-500";
                }
            }
        });
    }
    });
})();
