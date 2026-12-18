// SettingsNetwork — Cloudflare Tunnel
(function () {
    window.__TM_SettingsNetworkCloudflare = {
    _cfPoller: null,

    destroy() {
        if (this._cfPoller) {
            clearInterval(this._cfPoller);
            this._cfPoller = null;
        }
    },

    async loadCloudflareTunnelStatus() {
        const badge = document.getElementById('cf-tunnel-status-badge');
        const tokenInput = document.getElementById('cf-tunnel-token-input');
        const toggle = document.getElementById('cf-tunnel-toggle');
        if (!badge) {
            if (this._cfPoller) {
                clearInterval(this._cfPoller);
                this._cfPoller = null;
            }
            return;
        }
        if (typeof document !== 'undefined' && document.hidden) return;

        try {
            const res = await API.request('/api/v1/kasir/settings/cloudflare-tunnel/status');
            if (res.success && res.status) {
                const s = res.status;
                if (toggle) toggle.checked = s.enabled;
                if (tokenInput) {
                    if (s.token_set) {
                        tokenInput.value = '••••••••••••••••••••••••••••••••';
                        if (!tokenInput.dataset.focusBound) {
                            tokenInput.dataset.focusBound = 'true';
                            tokenInput.addEventListener('focus', () => {
                                if (tokenInput.value === '••••••••••••••••••••••••••••••••') {
                                    tokenInput.value = '';
                                }
                            });
                        }
                    } else {
                        tokenInput.value = '';
                        tokenInput.placeholder = 'Masukkan token eyJh...';
                    }
                }

                // Handle download progress
                if (s.download && s.download.downloading) {
                    this._cfWasDownloading = true;
                    const dl = s.download;
                    const downloadedMb = (dl.downloaded_bytes / 1048576).toFixed(1);
                    const totalMb = dl.total_bytes > 0 ? (dl.total_bytes / 1048576).toFixed(1) : '?';

                    badge.textContent = `🟡 Mengunduh cloudflared (${dl.percent}%)...`;
                    badge.className = 'px-3 py-1 rounded text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30';

                    Toast.progress(
                        'cf-download',
                        'Mengunduh cloudflared.exe',
                        dl.percent,
                        `${downloadedMb} MB / ${totalMb} MB`
                    );

                    if (!this._cfPoller) {
                        this._cfPoller = setInterval(() => this.loadCloudflareTunnelStatus(), 2000);
                    }
                    return;
                } else {
                    if (this._cfPoller) {
                        clearInterval(this._cfPoller);
                        this._cfPoller = null;
                    }
                    if (this._cfWasDownloading) {
                        this._cfWasDownloading = false;
                        if (s.download && s.download.percent === 100) {
                            Toast.progress('cf-download', 'Unduhan Selesai!', 100, 'cloudflared.exe berhasil diverifikasi');
                        }
                    }
                }

                if (s.running) {
                    badge.textContent = '🟢 Tunnel Aktif';
                    badge.className = 'px-3 py-1 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                } else if (s.enabled) {
                    badge.textContent = '🟡 Menghubungkan...';
                    badge.className = 'px-3 py-1 rounded text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30';
                } else {
                    badge.textContent = '🔴 Tunnel Nonaktif';
                    badge.className = 'px-3 py-1 rounded text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30';
                }
            }
        } catch (err) {
            badge.textContent = '⚠️ Gagal Load Status';
            badge.className = 'px-3 py-1 rounded text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700';
        }
    },

    async saveCloudflareToken() {
        const tokenInput = document.getElementById('cf-tunnel-token-input');
        const token = tokenInput ? tokenInput.value.trim() : '';

        if (!token || token === '••••••••••••••••••••••••••••••••') {
            Toast.error('Masukkan token Cloudflare Tunnel yang baru');
            return;
        }

        try {
            const res = await API.request('/api/v1/kasir/settings/cloudflare-tunnel/save-token', {
                method: 'POST',
                body: JSON.stringify({ token })
            });

            if (res.success) {
                Toast.success(res.message || 'Token berhasil disimpan');
                await this.loadCloudflareTunnelStatus();
            } else {
                Toast.error(res.error || 'Gagal menyimpan token');
            }
        } catch (err) {
            Toast.error('Gagal menyimpan token: ' + err.message);
        }
    },

    async toggleCloudflareTunnel(enable) {
        const toggle = document.getElementById('cf-tunnel-toggle');
        Toast.info(enable ? 'Mulai menjalankan Cloudflare Tunnel...' : 'Menghentikan Cloudflare Tunnel...');

        try {
            const res = await API.request('/api/v1/kasir/settings/cloudflare-tunnel/toggle', {
                method: 'POST',
                body: JSON.stringify({ enable })
            });

            if (res.success) {
                Toast.success(res.message);
                await this.loadCloudflareTunnelStatus();
            } else {
                if (toggle) toggle.checked = !enable;
                Toast.error(res.error || 'Gagal mengubah status tunnel');
            }
        } catch (err) {
            if (toggle) toggle.checked = !enable;
            Toast.error('Error saat mengubah status tunnel: ' + err.message);
        }
    }
    };
})();
