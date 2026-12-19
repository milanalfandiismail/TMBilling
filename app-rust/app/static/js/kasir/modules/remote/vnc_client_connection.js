/**
 * VNC Client - Singleton connection lifecycle
 */
(function () {
    const ns = window.__TMVncClient = window.__TMVncClient || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
        async connect() {
            const screen = document.getElementById('vnc-screen');
            const container = document.getElementById('vnc-container');
            const placeholder = document.getElementById('vnc-placeholder');
            const badge = document.getElementById('vnc-status-badge');
            const connectBtn = document.getElementById('vnc-connect-btn');
            const disconnectBtn = document.getElementById('vnc-disconnect-btn');
            const pwdInput = document.getElementById('vnc-password-input');
    
            if (!screen) return;
    
            badge.textContent = 'Memuat Modul VNC...';
            badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30';
    
            const RFBClass = await this.getRFB();
            if (!RFBClass) {
                badge.textContent = 'Gagal Load Module';
                badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30';
                Toast.error('Gagal memuat modul noVNC.');
                return;
            }
    
            badge.textContent = 'Menyiapkan Websockify...';
    
            let listenPort = 8081;
            let serverVncPassword = '';
            let startRes = null;
            try {
                startRes = await API.request('/api/v1/kasir/vnc/start', { method: 'POST' });
                if (startRes) {
                    if (startRes.listen_port) listenPort = startRes.listen_port;
                    if (startRes.vnc_password) serverVncPassword = startRes.vnc_password;
                }
            } catch (err) {
                badge.textContent = 'Gagal Start Service';
                badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30';
                Toast.error('Gagal memulai service VNC: ' + err.message);
                return;
            }
    
            if (!startRes || !startRes.token) {
                badge.textContent = 'Gagal Start Service';
                badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30';
                Toast.error('Token proxy VNC tidak tersedia.');
                return;
            }
            const token = startRes.token;
            const url = this.resolveWebSocketUrl(token, listenPort);
    
            const vncPassword = (pwdInput && pwdInput.value) ? pwdInput.value : serverVncPassword;
            badge.textContent = 'Menghubungkan...';
    
            // Disconnect sesi lama jika ada sebelum membuka koneksi baru (anti orphan socket/session leak)
            if (this.session) {
                try {
                    this.session.disconnect();
                } catch (e) {
                    console.warn('[VNCClient] Error disconnecting previous session:', e);
                }
                this.session = null;
                this.rfb = null;
            }
    
            const session = new VNCSession({
                screenContainer: screen,
                vncContainer: container,
                wsUrl: url,
                password: vncPassword,
                scaleViewport: this.scaleFactor,
                onConnect: () => {
                    if (this.session !== session) return;
                    this.rfb = session.rfb;
                    badge.textContent = 'Terhubung';
                    badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                    if (placeholder) placeholder.classList.add('hidden');
                    if (connectBtn) connectBtn.classList.add('hidden');
                    if (disconnectBtn) disconnectBtn.classList.remove('hidden');
                    Toast.success('Koneksi VNC Server Terhubung');
                },
                onDisconnect: (e) => {
                    if (this.session !== session) return;
                    badge.textContent = 'Terputus';
                    badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700';
                    if (placeholder) placeholder.classList.remove('hidden');
                    if (connectBtn) connectBtn.classList.remove('hidden');
                    if (disconnectBtn) disconnectBtn.classList.add('hidden');
    
                    const resBadge = document.getElementById('vnc-resolution-badge');
                    if (resBadge) resBadge.classList.add('hidden');
    
                    const kb = document.getElementById('vnc-virtual-keyboard');
                    if (kb) kb.classList.add('hidden');
                    const optPanel = document.getElementById('vnc-options-panel');
                    if (optPanel) optPanel.classList.add('hidden');
    
                    if (e.detail && e.detail.clean) {
                        Toast.info('Koneksi VNC ditutup');
                    } else {
                        Toast.error('Koneksi VNC terputus (Cek apakah TightVNC Server aktif di 127.0.0.1:5900)');
                    }
                    this.session = null;
                    this.rfb = null;
                },
                onError: (err) => {
                    if (this.session !== session) return;
                    badge.textContent = 'Gagal Koneksi';
                    badge.className = 'px-2 py-1 md:px-3 md:py-1.5 rounded text-[10px] md:text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30';
                    Toast.error('Gagal VNC: ' + err.message);
                    this.session = null;
                    this.rfb = null;
                },
                onResolution: (w, h) => {
                    if (this.session !== session) return;
                    this.remoteResolution = { width: w, height: h };
                    const resBadge = document.getElementById('vnc-resolution-badge');
                    if (resBadge) {
                        const modeText = this.scaleFactor ? 'FIT' : '1:1';
                        resBadge.textContent = `${w} × ${h} (${modeText})`;
                        resBadge.classList.remove('hidden');
                    }
                },
                onClipboard: (text) => {
                    if (this.session !== session) return;
                    this.lastReceivedClipboard = text;
                    const recInput = document.getElementById('vnc-clipboard-received-text');
                    if (recInput) recInput.value = text;
                    const badge = document.getElementById('vnc-clipboard-status-badge');
                    if (badge && text) {
                        badge.textContent = 'Tersinkronisasi';
                        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                        setTimeout(() => {
                            badge.textContent = 'Tersinkronisasi';
                            badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-800 text-neutral-400 border border-neutral-700';
                        }, 3000);
                    }
                    if (text && text.trim()) {
                        Toast.info('📋 Teks disalin dari Remote VNC');
                    }
                }
            });
            this.session = session;
    
            await session.connect();
        },
    });
})();
