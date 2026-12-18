// app/static/js/kasir/modules/dashboard/dashboard_process_monitor.js

/**
 * Modul Monitoring Proses Windows Client pada Dashboard Kasir.
 * Menangani penayangan tabel proses, pencarian proses, penyegaran proses on-demand,
 * dan penghentian paksa (kill process).
 */

const DashboardProcessMonitor = Object.assign({
    _activeProcesses: [],
    _lastUpdatedTsMap: {},
    _refreshIntervals: {},
    _isRefreshing: {},
    _livePollingTimer: null,

    async loadProcesses(pcId, isManualRefresh = false, skipTrigger = false, isSilent = false) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;

        // Jika silent background polling berjalan saat proses refresh manual aktif, skip agar tidak terjadi konflik
        if (isSilent && (this._isRefreshing[pcId] || this._refreshIntervals[pcId])) {
            return;
        }

        const container = document.getElementById('modal-process-list');
        const countEl = document.getElementById('modal-pc-count');

        if (isManualRefresh && this._refreshIntervals[pcId]) {
            clearInterval(this._refreshIntervals[pcId]);
            delete this._refreshIntervals[pcId];
        }

        if (!isSilent && (!this._activeProcesses || !this._activeProcesses.length)) {
            // 1. Tampilkan Skeleton Loader HANYA saat data awal belum ada
            if (container) container.innerHTML = this.renderSkeleton(8);
        }

        if (!isManualRefresh) {
            // Mode A: Pembukaan Tab / Inisial / Silent Background Polling
            return this._loadProcessesInitial(pcId, isSilent, container, countEl);
        }

        // Mode B: Tombol "Segarkan" diklik atau Menunggu hasil Kill (On-demand ke Client PC + Polling)
        return this._loadProcessesRefresh(pcId, skipTrigger, countEl);
    }
}, window.__TM_DashboardProcessMonitorParts || {});

window.DashboardProcessMonitor = DashboardProcessMonitor;
