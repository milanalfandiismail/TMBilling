window.__TMMikrotik = window.__TMMikrotik || {};
window.__TMMikrotik.load = {
    init: function () {
        this.loadSettings();
    },

    refreshLive: function () {
        if (typeof App !== 'undefined' && App.currentTab !== 'mikrotik') return;
        return this.loadSettings(true);
    },

    loadSettings: function (isSilent = false) {
        API.request('/api/v1/kasir/mikrotik/config')
            .then(res => {
                if (res.success) {
                    const config = res.data;
                    const newFingerprint = JSON.stringify(config);
                    if (isSilent && this._lastFingerprint === newFingerprint) {
                        return;
                    }
                    this._lastFingerprint = newFingerprint;

                    const enabledEl = document.getElementById('mikrotik-enabled');
                    const hostEl = document.getElementById('mikrotik-host');
                    const portEl = document.getElementById('mikrotik-port');
                    const userEl = document.getElementById('mikrotik-username');
                    const passEl = document.getElementById('mikrotik-password');
                    const profEl = document.getElementById('mikrotik-profile');

                    if (enabledEl) enabledEl.checked = config.enabled;
                    if (hostEl) hostEl.value = config.host || '';
                    if (portEl) portEl.value = config.port || '8728';
                    if (userEl) userEl.value = config.username || '';
                    if (passEl) passEl.value = config.password || '';
                    if (profEl) profEl.value = config.hotspot_profile || 'default';
                    this.updateUIState();
                }
            })
            .catch(err => {
                if (!isSilent) {
                    Toast.show('Gagal memuat pengaturan MikroTik', 'error');
                }
            });
    },

    updateUIState: function() {
        const isEnabled = document.getElementById('mikrotik-enabled').checked;
        const testBtn = document.getElementById('btn-mikrotik-test');
        const syncBtn = document.getElementById('btn-mikrotik-sync');
        if (testBtn) {
            testBtn.disabled = !isEnabled;
            if (!isEnabled) testBtn.classList.add('opacity-50', 'cursor-not-allowed');
            else testBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
        if (syncBtn) {
            syncBtn.disabled = !isEnabled;
            if (!isEnabled) syncBtn.classList.add('opacity-50', 'cursor-not-allowed');
            else syncBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }
};
