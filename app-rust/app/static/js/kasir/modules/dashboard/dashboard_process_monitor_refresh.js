// app/static/js/kasir/modules/dashboard/dashboard_process_monitor_refresh.js

(function () {
    window.__TM_DashboardProcessMonitorParts = window.__TM_DashboardProcessMonitorParts || {};
    Object.assign(window.__TM_DashboardProcessMonitorParts, {
    async _loadProcessesRefresh(pcId, skipTrigger, countEl) {
    this._isRefreshing[pcId] = true;
    if (countEl) countEl.innerText = 'MEMINTA...';
    this._setBtnLoading('Menyegarkan...');

    let initialTs = this._lastUpdatedTsMap[pcId] || 0;

    try {
        // Jika belum tahu initial timestamp, cek dulu status saat ini
        if (initialTs === 0) {
            try {
                const initRes = await API.request(`/api/v1/kasir/monitor/processes/${pcId}`);
                if (initRes && initRes.success && initRes.last_updated_ts) {
                    initialTs = initRes.last_updated_ts;
                    this._lastUpdatedTsMap[pcId] = initialTs;
                }
            } catch (_) {}
        }

        const triggerTime = Date.now();
        if (!skipTrigger) {
            // Kirim trigger refresh processes ke PC client
            const triggerRes = await API.request(`/api/v1/kasir/monitor/processes/${pcId}/trigger`, {
                method: 'POST'
            });

            if (!triggerRes.success) {
                throw new Error(triggerRes.error || 'Gagal mengirim permintaan refresh proses');
            }

            Toast.success('Permintaan proses dikirim ke PC client!');
        }
        if (countEl) countEl.innerText = 'MENUNGGU...';

        let attempts = 0;
        const maxAttempts = 15; // 15 attempts * 1.5 detik = 22.5 detik

        this._refreshIntervals[pcId] = setInterval(async () => {
            attempts++;
            try {
                const pollRes = await API.request(`/api/v1/kasir/monitor/processes/${pcId}`);
                if (pollRes && pollRes.success) {
                    const currentTs = pollRes.last_updated_ts || 0;
                    const sorted = this._sortProcesses(pollRes.data || []);
                    const isUpdated = initialTs > 0 ? (currentTs > initialTs) : (currentTs > 0);
                    const isRecent = currentTs >= triggerTime - 1000;
                    const isDataChanged = JSON.stringify(sorted) !== JSON.stringify(this._activeProcesses);

                    if (isUpdated || isRecent || isDataChanged || (attempts >= 2 && Array.isArray(pollRes.data) && pollRes.data.length > 0)) {
                        this._cleanUpRefresh(pcId);

                        this._lastUpdatedTsMap[pcId] = currentTs || Date.now();
                        this._activeProcesses = sorted;
                        this.renderProcessRows(pcId, this._activeProcesses);
                        this._setupSearchFilter(pcId);

                        Toast.success('Daftar proses PC berhasil diperbarui!');
                        this._restoreBtn();
                        return;
                    }
                }
            } catch (err) {
                console.error('[DashboardProcessMonitor] Error polling processes:', err);
            }

            if (attempts >= maxAttempts) {
                this._cleanUpRefresh(pcId);

                try {
                    const fallbackRes = await API.request(`/api/v1/kasir/monitor/processes/${pcId}`);
                    if (fallbackRes && fallbackRes.success) {
                        this._activeProcesses = this._sortProcesses(fallbackRes.data || []);
                        this.renderProcessRows(pcId, this._activeProcesses);
                        this._setupSearchFilter(pcId);
                    }
                } catch (_) {}

                Toast.info('Batas waktu habis: Memuat data proses terakhir dari server.');
                this._restoreBtn();
            }
        }, 1500);

    } catch (err) {
        console.error('[DashboardProcessMonitor] Refresh processes trigger error:', err);
        Toast.error(err.message || 'Gagal mengirim permintaan refresh proses');
        this._cleanUpRefresh(pcId);
        this._restoreBtn();
        if (countEl) countEl.innerText = '0 PROSES';
        try {
            const fallbackRes = await API.request(`/api/v1/kasir/monitor/processes/${pcId}`);
            if (fallbackRes && fallbackRes.success) {
                this._activeProcesses = this._sortProcesses(fallbackRes.data || []);
                this.renderProcessRows(pcId, this._activeProcesses);
                this._setupSearchFilter(pcId);
            }
        } catch (_) {}
    }
    }
    });
})();
