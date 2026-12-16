/**
 * VNC Client - RFB loader, display controls, password
 */
(function () {
    const ns = window.__TMVncClient = window.__TMVncClient || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
        async getRFB() {
            if (this.RFBClass) return this.RFBClass;
            if (window.RFB) {
                this.RFBClass = window.RFB;
                return this.RFBClass;
            }
            try {
                const mod = await import('/static/vendor/novnc/core/rfb.js');
                this.RFBClass = mod.default;
                window.RFB = mod.default;
                return this.RFBClass;
            } catch (err) {
                console.error('Gagal memuat modul noVNC RFB:', err);
                return null;
            }
        },

        createSession(options) {
            return new VNCSession(options);
        },

        resolveWebSocketUrl(token, defaultPort = 8081) {
            // Cek apakah sedang memilih cabang remote
            const activeBranchId = sessionStorage.getItem('active_branch_id');
            if (activeBranchId && activeBranchId !== '0' && typeof BranchManager !== 'undefined' && BranchManager.branches) {
                const branch = BranchManager.branches.find(b => String(b.id) === String(activeBranchId));
                if (branch && branch.url) {
                    try {
                        const u = new URL(branch.url);
                        if (u.protocol === 'https:') {
                            return `wss://${u.host}/ws/vnc?token=${encodeURIComponent(token)}`;
                        } else {
                            const port = u.port || defaultPort;
                            return `ws://${u.hostname}:${port}/ws/vnc?token=${encodeURIComponent(token)}`;
                        }
                    } catch (e) {
                        console.warn('[VNC] Gagal parse URL remote branch:', e);
                    }
                }
            }
    
            // Default: Host lokal saat ini
            if (window.location.protocol === 'https:') {
                return `wss://${window.location.host}/ws/vnc?token=${encodeURIComponent(token)}`;
            } else {
                return `ws://${window.location.hostname}:${defaultPort}/ws/vnc?token=${encodeURIComponent(token)}`;
            }
        },

        disconnect() {
            if (this.session) {
                this.session.disconnect();
                this.session = null;
                this.rfb = null;
            }
        },

        toggleScale() {
            if (this.session) {
                this.session.toggleScale();
                this.scaleFactor = this.session.scaleFactor;
                this.applyDisplayModeHUD();
            }
        },

        applyDisplayModeHUD() {
            const scaleLabel = document.getElementById('vnc-scale-label');
            const scaleBtn = document.getElementById('vnc-scale-btn');
            const resBadge = document.getElementById('vnc-resolution-badge');
    
            if (this.scaleFactor) {
                if (scaleLabel) scaleLabel.textContent = 'Fit Layar';
                if (scaleBtn) {
                    scaleBtn.className = 'flex-1 md:flex-none px-3 py-1.5 bg-emerald-950/40 border border-emerald-800/60 hover:bg-emerald-900/40 text-emerald-400 text-xs lg:text-sm font-bold rounded transition-colors whitespace-nowrap flex items-center gap-1.5 justify-center';
                }
            } else {
                if (scaleLabel) scaleLabel.textContent = '1:1 Asli';
                if (scaleBtn) {
                    scaleBtn.className = 'flex-1 md:flex-none px-3 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-xs lg:text-sm font-bold rounded transition-colors whitespace-nowrap flex items-center gap-1.5 justify-center';
                }
            }
    
            if (this.remoteResolution.width > 0 && resBadge) {
                const modeText = this.scaleFactor ? 'FIT' : '1:1';
                resBadge.textContent = `${this.remoteResolution.width} × ${this.remoteResolution.height} (${modeText})`;
            }
        },

        toggleFullscreen() {
            const container = document.getElementById('vnc-container');
            if (!container) return;
            if (!document.fullscreenElement) {
                container.requestFullscreen().then(() => {
                    setTimeout(() => {
                        if (this.session) this.session.applyDisplayMode();
                        this.applyDisplayModeHUD();
                    }, 100);
                }).catch(err => {
                    Toast.error('Gagal fullscreen: ' + err.message);
                });
            } else {
                document.exitFullscreen().then(() => {
                    setTimeout(() => {
                        if (this.session) this.session.applyDisplayMode();
                        this.applyDisplayModeHUD();
                    }, 100);
                });
            }
        },

        toggleMobileOptions() {
            const panel = document.getElementById('vnc-options-panel');
            if (panel) panel.classList.toggle('hidden');
        },

        async load() {
            try {
                const res = await API.settings.getAll();
                if (res && res.success && res.settings && res.settings.vnc_password !== undefined) {
                    const pwdInput = document.getElementById('vnc-password-input');
                    if (pwdInput) pwdInput.value = res.settings.vnc_password;
                }
            } catch (err) {
                console.error('Gagal memuat password VNC global:', err);
            }
        },

        async saveGlobalPassword() {
            const pwdInput = document.getElementById('vnc-password-input');
            if (!pwdInput) return;
            const val = pwdInput.value;
            const saveBtn = document.getElementById('vnc-save-pw-btn');
            if (saveBtn) saveBtn.disabled = true;
            try {
                await API.request('/api/v1/kasir/settings/vnc_password', {
                    method: 'PUT',
                    body: JSON.stringify({ value: val })
                });
                Toast.success('Password VNC berhasil disimpan ke server');
            } catch (err) {
                Toast.error('Gagal menyimpan password VNC: ' + err.message);
            } finally {
                if (saveBtn) saveBtn.disabled = false;
            }
        },
    });
})();
