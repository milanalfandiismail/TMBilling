// app/static/js/kasir/modules/dashboard/dashboard_process_monitor_load.js

(function () {
    window.__TM_DashboardProcessMonitorParts = window.__TM_DashboardProcessMonitorParts || {};
    Object.assign(window.__TM_DashboardProcessMonitorParts, {
    _setBtnLoading(text = 'Menyegarkan...') {
            const btn = document.getElementById('btn-refresh-processes');
            if (btn) {
                btn.disabled = true;
                btn.classList.add('opacity-50', 'cursor-not-allowed');
                // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                btn.innerHTML = `
                    <span class="inline-flex items-center gap-1.5">
                        <svg class="animate-spin -ml-0.5 h-3.5 w-3.5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        ${text}
                    </span>
                `;
            }
    },

    _restoreBtn() {
            const btn = document.getElementById('btn-refresh-processes');
            if (btn) {
                btn.disabled = false;
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
                btn.innerHTML = 'Segarkan';
            }
    },

    _cleanUpRefresh(pcId) {
        if (this._refreshIntervals[pcId]) {
            clearInterval(this._refreshIntervals[pcId]);
            delete this._refreshIntervals[pcId];
        }
        delete this._isRefreshing[pcId];
    },

    async _loadProcessesInitial(pcId, isSilent, container, countEl) {
        if (!isSilent) {
            if (countEl) countEl.innerText = 'MEMUAT...';
            this._setBtnLoading('Memuat...');
        }
        try {
            const json = await API.request(`/api/v1/kasir/monitor/processes/${pcId}`);
            if (!json.success) throw new Error(json.error || 'Gagal memuat proses');

            if (json.last_updated_ts) {
                this._lastUpdatedTsMap[pcId] = json.last_updated_ts;
            }

            const sorted = this._sortProcesses(json.data || []);
            const isChanged = JSON.stringify(sorted) !== JSON.stringify(this._activeProcesses);

            if (isChanged || !isSilent) {
                this._activeProcesses = sorted;
                const searchInput = document.getElementById('input-search-processes');
                const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
                if (query) {
                    const filtered = this._activeProcesses.filter(p =>
                        (p.name && p.name.toLowerCase().includes(query)) ||
                        (p.title && p.title.toLowerCase().includes(query))
                    );
                    this.renderProcessRows(pcId, filtered);
                } else {
                    this.renderProcessRows(pcId, this._activeProcesses);
                }
                this._setupSearchFilter(pcId);

                if (this._isRefreshing[pcId] || this._refreshIntervals[pcId]) {
                    this._cleanUpRefresh(pcId);
                    this._restoreBtn();
                    Toast.success('Daftar proses PC berhasil diperbarui!');
                }
            }
        } catch (err) {
            if (!isSilent) {
                console.error('[DashboardProcessMonitor] Load initial processes error:', err);
                if (container) {
                    container.innerHTML = `<div class="col-span-full py-12 text-center text-red-400 text-xs lg:text-sm font-mono">Gagal memuat: ${typeof escapeHtml === 'function' ? escapeHtml(err.message) : err.message}</div>`;
                }
                if (countEl) countEl.innerText = '0 PROSES';
            }
        } finally {
            if (!isSilent || !this._isRefreshing[pcId]) {
                this._restoreBtn();
            }
        }
        return;
    }
    });
})();
