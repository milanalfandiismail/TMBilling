(function () {
    const ns = window.__TM_ModalRemote = window.__TM_ModalRemote || {};

    ns.waitForVncProxy = async function (pcId, timeoutMs = 30000, intervalMs = 700) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            // Cek apakah modal masih terbuka dan elemen canvas/vnc masih ada di DOM
            const screen = document.getElementById('modal-vnc-screen');
            if (!screen) return null; // Modal sudah ditutup oleh user

            const st = await API.request('/api/v1/kasir/monitor/vnc_client/' + pcId + '/status');
            if (st && st.active && st.token) return st;
            await new Promise(r => setTimeout(r, intervalMs));
        }
        return null;
    };

    ns.startRemote = async function (pcId, pcKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const loading = document.getElementById('modal-vnc-loading');
        if (loading) loading.classList.remove('hidden');

        const connectBtn = document.getElementById('modal-vnc-connect-btn');
        if (connectBtn) connectBtn.classList.add('hidden');

        try {
            const res = await API.request(`/api/v1/kasir/monitor/vnc_client/${pcId}/start`, { method: 'POST' });
            if (!res || !res.success) {
                throw new Error((res && res.error) || 'Gagal memulai VNC di client');
            }

            const proxy = await this.waitForVncProxy(pcId);
            if (!proxy) throw new Error('Proxy VNC tidak siap. Periksa service websockify di server.');
            const token = proxy.token;
            const port = proxy.port || 8081;
            let url = (typeof VNCClient !== 'undefined' && VNCClient.resolveWebSocketUrl)
                ? VNCClient.resolveWebSocketUrl(token, port)
                : (window.location.protocol === 'https:'
                    ? `wss://${window.location.host}/ws/vnc?token=${encodeURIComponent(token)}`
                    : `ws://${window.location.hostname}:${port}/ws/vnc?token=${encodeURIComponent(token)}`);

            const screen = document.getElementById('modal-vnc-screen');
            const container = document.getElementById('modal-vnc-container');
            const placeholder = document.getElementById('modal-vnc-placeholder');
            const statusBadge = document.getElementById('modal-vnc-status-badge');
            const disconnectBtn = document.getElementById('modal-vnc-disconnect-btn');
            const kbBtn = document.getElementById('modal-vnc-keyboard-btn');
            const clipBtn = document.getElementById('modal-vnc-clip-btn');

            this.vncSession = VNCClient.createSession({
                screenContainer: screen,
                vncContainer: container,
                wsUrl: url,
                password: res.vnc_password,
                scaleViewport: true,
                onConnect: () => {
                    if (loading) loading.classList.add('hidden');
                    if (placeholder) placeholder.classList.add('hidden');
                    if (statusBadge) {
                        statusBadge.textContent = 'Terhubung';
                        statusBadge.className = 'px-2 py-1 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                    }
                    if (disconnectBtn) disconnectBtn.classList.remove('hidden');
                    if (kbBtn) kbBtn.classList.remove('opacity-40', 'cursor-not-allowed');
                    if (clipBtn) clipBtn.classList.remove('opacity-40', 'cursor-not-allowed');
                    Toast.success(`Remote Control PC ${pcKode} aktif!`);
                },
                onDisconnect: (e) => {
                    if (loading) loading.classList.add('hidden');
                    const isAbnormal = e && e.detail && !e.detail.clean;
                    if (isAbnormal) {
                        Toast.error(`Koneksi remote ke PC ${pcKode} terputus. Periksa proxy VNC di server dan status TightVNC di PC client.`);
                    }
                    this._resetRemoteUi();
                },
                onError: (err) => {
                    if (loading) loading.classList.add('hidden');
                    Toast.error(`Gagal koneksi remote: ${Utils.escapeHtml(err.message)}`);
                    this._resetRemoteUi();
                },
                onResolution: (w, h) => {
                    const resBadge = document.getElementById('modal-vnc-resolution');
                    if (resBadge) {
                        const modeText = this.vncSession.scaleFactor ? 'FIT' : '1:1';
                        resBadge.textContent = `${w} × ${h} (${modeText})`;
                        resBadge.classList.remove('hidden');
                    }
                },
                onClipboard: (text) => {
                    const rec = document.getElementById('modal-vnc-clip-rec');
                    if (rec) rec.value = text;
                    if (text && text.trim()) {
                        Toast.info(`📋 Teks disalin dari Remote PC ${pcKode}`);
                    }
                }
            });

            await this.vncSession.connect();

        } catch (err) {
            Toast.error(Utils.escapeHtml(err.message || 'Gagal memulai remote session'));
            if (loading) loading.classList.add('hidden');
            if (connectBtn) connectBtn.classList.remove('hidden');
            this._resetRemoteUi();
        }
    };

    ns._resetRemoteUi = function () {
        if (this.vncSession) {
            this.vncSession.disconnect();
            this.vncSession = null;
        }

        const statusBadge = document.getElementById('modal-vnc-status-badge');
        if (statusBadge) {
            statusBadge.textContent = 'Terputus';
            statusBadge.className = 'px-2 py-1 rounded text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700';
        }

        const resBadge = document.getElementById('modal-vnc-resolution');
        if (resBadge) resBadge.classList.add('hidden');

        const placeholder = document.getElementById('modal-vnc-placeholder');
        if (placeholder) placeholder.classList.remove('hidden');

        const connectBtn = document.getElementById('modal-vnc-connect-btn');
        if (connectBtn) connectBtn.classList.remove('hidden');

        const disconnectBtn = document.getElementById('modal-vnc-disconnect-btn');
        if (disconnectBtn) disconnectBtn.classList.add('hidden');

        const kbBtn = document.getElementById('modal-vnc-keyboard-btn');
        if (kbBtn) kbBtn.classList.add('opacity-40', 'cursor-not-allowed');

        const clipBtn = document.getElementById('modal-vnc-clip-btn');
        if (clipBtn) clipBtn.classList.add('opacity-40', 'cursor-not-allowed');

        const kb = document.getElementById('modal-vnc-virtual-keyboard');
        if (kb) kb.classList.add('hidden');

        const clipDrawer = document.getElementById('modal-vnc-clipboard-drawer');
        if (clipDrawer) clipDrawer.classList.add('hidden');
    };

    ns.disconnectRemote = async function (pcId) {
        this._resetRemoteUi();
        try {
            await API.request(`/api/v1/kasir/monitor/vnc_client/${pcId}/stop`, { method: 'POST' });
        } catch (err) {
            console.error('[DashboardDetailModal] Error stopping remote proxy:', err);
        }
    };

    ns.stopRemote = async function (pcId) {
        if (this.vncSession) {
            this.vncSession.disconnect();
            this.vncSession = null;
        }

        const menu = document.getElementById('view-action-menu');
        const vncView = document.getElementById('view-remote-client');
        if (menu) menu.classList.remove('hidden');
        if (vncView) vncView.classList.add('hidden');
        document.getElementById('modal-card-main-footer')?.classList.remove('hidden');

        try {
            await API.request(`/api/v1/kasir/monitor/vnc_client/${pcId}/stop`, { method: 'POST' });
        } catch (err) {
            console.error('[DashboardDetailModal] Error stopping remote proxy:', err);
        }
    };

})();
