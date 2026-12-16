// app/static/js/kasir/modules/server_monitor/server_monitor_lifecycle.js

(function () {
    window.__TMServerMonitorParts = window.__TMServerMonitorParts || {};
    Object.assign(window.__TMServerMonitorParts, {
    start() {
        if (this.isPolling) return;
        this.isPolling = true;
        this.checkLHMStatus();
        this.fetchMetrics();
        this.interval = setInterval(() => this.refreshLive(), 5000);
        this._onVisibility = () => this.refreshLive();
        document.addEventListener('visibilitychange', this._onVisibility);
    },

    stop() {
        if (!this.isPolling) return;
        this.isPolling = false;
        if (this.interval) clearInterval(this.interval);
        if (this._onVisibility) document.removeEventListener('visibilitychange', this._onVisibility);
        this._onVisibility = null;
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'server_statistic') return;
        if (document.hidden) return;
        return this.fetchMetrics();
    },
    
    async checkLHMStatus() {
        try {
            const res = await API.request('/api/v1/kasir/server-monitor/lhm/status');
            if (res.success) {
                const toggle = document.getElementById('lhm-toggle');
                if (toggle) toggle.checked = res.is_running;
            }
        } catch (e) {
            console.error('Failed to check LHM status', e);
        }
    },
    
    async toggleLHM(isEnabled) {
        try {
            const endpoint = isEnabled ? '/api/v1/kasir/server-monitor/lhm/start' : '/api/v1/kasir/server-monitor/lhm/stop';
            const res = await API.request(endpoint, { method: 'POST' });
            if (res.success) {
                Toast.success(res.message);
            } else {
                Toast.error(res.error || 'Terjadi kesalahan sistem');
                document.getElementById('lhm-toggle').checked = !isEnabled;
            }
        } catch (e) {
            console.error(e);
            Toast.error('Gagal menghubungi server');
            document.getElementById('lhm-toggle').checked = !isEnabled;
        }
    },

    async fetchMetrics() {
        try {
            const res = await API.request('/api/v1/kasir/server-monitor');
            if (res.success && res.data) {
                this.updateUI(res.data);
                document.getElementById('sm-status').innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span> Online';
                document.getElementById('sm-status').classList.replace('text-neutral-500', 'text-emerald-500');
                document.getElementById('sm-status').classList.replace('text-red-500', 'text-emerald-500');
            }
        } catch (err) {
            console.error('Server Monitor Error:', err);
            document.getElementById('sm-status').innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></span> Terputus';
            document.getElementById('sm-status').classList.replace('text-emerald-500', 'text-red-500');
            document.getElementById('sm-status').classList.replace('text-neutral-500', 'text-red-500');
        }
    },
    });
})();
