/**
 * VNC Client - connection (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncCore = window.__TMVncCore || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
    async connect() {
        const RFBClass = await VNCClient.getRFB();
        if (!RFBClass) {
            this.options.onError(new Error('Gagal memuat modul noVNC'));
            return;
        }

        const isMobile = this.isMobileDevice();
        try {
            if (this.options.screenContainer) {
                this.options.screenContainer.innerHTML = '';
            }

            this.rfb = new RFBClass(this.options.screenContainer, this.options.wsUrl, {
                credentials: { password: this.options.password },
                scaleViewport: this.scaleFactor,
                clipViewport: false,
                dragViewport: false
            });
            try {
                this.rfb.showDotCursor = !isMobile;
            } catch (e) { }
            try {
                this.rfb.background = 'transparent';
            } catch (e) { }

            this.rfb.addEventListener('credentialsrequired', () => {
                const pass = prompt('TightVNC meminta Password:');
                if (pass !== null) {
                    this.rfb.sendCredentials({ password: pass });
                }
            });

            this.rfb.addEventListener('connect', () => {
                if (isMobile && this.rfb._gestures) {
                    try { this.rfb._gestures.detach(); } catch (e) { }
                }
                this.zoomLevel = 1.0;
                this.panX = 0;
                this.panY = 0;
                this.isPinchZooming = false;
                this.enforceMobileCursorBehavior();
                this.applyDisplayMode();
                this.setupResizeObserver();
                this.setupCanvasTouchEmulation();
                this.setupClipboardShortcuts();

                setTimeout(() => {
                    if (this.rfb) {
                        try { this.rfb.focus(); } catch (e) { }
                    }
                }, 50);

                this.options.onConnect();
            });

            this.rfb.addEventListener('firstframe', () => {
                this.updateResolutionInfo();
                this.enforceMobileCursorBehavior();
                this.applyDisplayMode();
            });

            this.rfb.addEventListener('desktopname', () => {
                this.updateResolutionInfo();
            });

            this.rfb.addEventListener('clipboard', (e) => {
                const text = (e && e.detail && typeof e.detail.text === 'string') ? e.detail.text : '';
                this.lastRemoteClipboard = text;

                // Batalkan status copy file/folder karena remote terbukti mengirimkan teks clipboard
                if (this._potentialCopyTimer) {
                    clearTimeout(this._potentialCopyTimer);
                    this._potentialCopyTimer = null;
                }
                this._isRemoteFileFolder = false;

                // Sinkronkan teks dari remote langsung ke clipboard host kasir
                if (text) {
                    this.copyTextToHost(text, false);
                }

                const recInput = document.getElementById('vnc-clipboard-received-text');
                if (recInput) recInput.value = text;

                const badge = document.getElementById('vnc-clipboard-status-badge');
                if (badge && text) {
                    badge.textContent = 'Tersinkronisasi';
                    badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-800 text-emerald-400 border border-emerald-700/50';
                }

                if (typeof this.onClipboardCallback === 'function') {
                    this.onClipboardCallback(text);
                }
                window.dispatchEvent(new CustomEvent('vnc-clipboard-received', { detail: { text, session: this } }));

                // Saat remote menyelesaikan Ctrl+C (mengirim clipboard), pastikan Ctrl tidak tertinggal aktif di remote
                // HANYA lepaskan jika user sudah tidak lagi menekan Ctrl secara fisik di keyboard
                if (!this._isPhysicalCtrlDown && !this.modifiers['Ctrl']) {
                    setTimeout(() => {
                        if (this.rfb && !this._isPhysicalCtrlDown && !this.modifiers['Ctrl']) {
                            try {
                                this.rfb.sendKey(0xffe3, 'ControlLeft', false);
                                this.rfb.sendKey(0xffe4, 'ControlRight', false);
                            } catch (e) { }
                        }
                    }, 50);
                }
            });

            this.rfb.addEventListener('disconnect', (e) => {
                if (this.resizeObserver) {
                    this.resizeObserver.disconnect();
                    this.resizeObserver = null;
                }
                this.releaseAllModifiers();
                this.options.onDisconnect(e);
            });

        } catch (err) {
            this.options.onError(err);
        }
    }
    });
})();
