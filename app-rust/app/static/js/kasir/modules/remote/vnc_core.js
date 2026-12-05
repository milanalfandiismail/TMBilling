/**
 * VNC Client - Core RFB Session & Clipboard
 */
class VNCSession {
    constructor(options) {
        this.options = Object.assign({
            screenContainer: null, // DOM element for canvas mount
            vncContainer: null,    // wrapper/container element
            wsUrl: '',
            password: '',
            scaleViewport: true,
            onConnect: () => { },
            onDisconnect: () => { },
            onError: () => { },
            onResolution: () => { }
        }, options);

        this.rfb = null;
        this.scaleFactor = this.options.scaleViewport;
        this.zoomLevel = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.isPinchZooming = false;
        this.modifiers = { Ctrl: false, Alt: false, Win: false, Shift: false };
        this.remoteResolution = { width: 0, height: 0 };
        this.resizeObserver = null;
        this.keyboardLayout = 'letters';
        this.shiftActive = false;
        this.lastRemoteClipboard = '';
        this.onClipboardCallback = this.options.onClipboard || null;
        this._boundKeyDown = null;
        this._boundPasteHandler = null;
        this._lastToastMsg = '';
        this._lastToastTime = 0;
        this._isPhysicalCtrlDown = false;
        this._isPastingSequence = false;
        this._lastPasteTimestamp = 0;
        this._pasteSeqId = 0;
        this._currentPasteSeqId = 0;
        this._lastHandledPasteSeqId = 0;
        this._isRemoteFileFolder = false;
        this._potentialCopyTimer = null;
    }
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

    disconnect() {
        this.teardownClipboardShortcuts();
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
        this.releaseAllModifiers();
        if (this.rfb) {
            this.rfb.disconnect();
            this.rfb = null;
        }
        const container = this.options.vncContainer;
        if (container) {
            container.removeAttribute('data-unified-touch-attached');
            const newContainer = container.cloneNode(true);
            if (container.parentNode) {
                container.parentNode.replaceChild(newContainer, container);
            }
            this.options.vncContainer = newContainer;
            if (this.options.screenContainer) {
                const screenId = this.options.screenContainer.id;
                const newScreen = newContainer.querySelector(`#${screenId}`) || document.getElementById(screenId);
                if (newScreen) {
                    this.options.screenContainer = newScreen;
                    newScreen.innerHTML = '';
                }
            }
        } else if (this.options.screenContainer) {
            this.options.screenContainer.innerHTML = '';
        }
    }

    updateResolutionInfo() {
        if (!this.rfb) return;
        const w = this.rfb._fbWidth || (this.rfb._display ? this.rfb._display._fbWidth : 0);
        const h = this.rfb._fbHeight || (this.rfb._display ? this.rfb._display._fbHeight : 0);
        if (w > 0 && h > 0) {
            this.remoteResolution = { width: w, height: h };
            this.options.onResolution(w, h);
        }
    }

    sendClipboard(text) {
        if (!this.rfb) return false;
        try {
            this.rfb.clipboardPasteFrom(text);
            return true;
        } catch (e) {
            console.error('[VNC] Error sending clipboard to remote:', e);
            return false;
        }
    }

    getRemoteClipboard() {
        return this.lastRemoteClipboard || '';
    }

    async readHostClipboard() {
        if (navigator.clipboard && navigator.clipboard.readText) {
            try {
                return await navigator.clipboard.readText();
            } catch (e) {
                console.warn('[VNC] Clipboard readText error:', e);
            }
        }
        return null;
    }

    executePasteSequence() {
        if (!this.rfb) return;

        const ctrl = 0xffe3;
        const vKey = 0x0076; // XK_v

        // Kembalikan fokus ke canvas segera jika bridgeEl sempat tersentuh
        if (this.bridgeEl && document.activeElement === this.bridgeEl) {
            try { this.bridgeEl.blur(); } catch (e) { }
        }
        try { this.rfb.focus(); } catch (e) { }

        // Jeda singkat 35ms agar paket ClientCutText tiba di TightVNC server via WebSocket sebelum tombol ditekan
        setTimeout(() => {
            if (!this.rfb) return;

            // Tahap 1: Pastikan Ctrl aktif di remote
            this.rfb.sendKey(ctrl, 'ControlLeft', true);

            setTimeout(() => {
                if (!this.rfb) return;

                // Tahap 2: Tekan tombol V (Ctrl sudah aktif di remote)
                this.rfb.sendKey(vKey, 'KeyV', true);

                setTimeout(() => {
                    if (!this.rfb) return;

                    // Tahap 3: Lepaskan V terlebih dahulu (Ctrl tetap ditahan)
                    this.rfb.sendKey(vKey, 'KeyV', false);

                    setTimeout(() => {
                        if (!this.rfb) return;

                        // Tahap 4: JANGAN lepaskan Ctrl jika user masih menekan tombol fisik Ctrl di keyboard
                        // atau jika modifier Ctrl di toolbar sedang aktif!
                        // Dengan mempertahankan Ctrl DOWN, user bisa langsung menekan Ctrl+A atau Ctrl+V berulang kali.
                        if (this._isPhysicalCtrlDown || this.modifiers['Ctrl']) {
                            this.rfb.sendKey(ctrl, 'ControlLeft', true);
                        } else {
                            this.rfb.sendKey(ctrl, 'ControlLeft', false);
                        }
                    }, 20);
                }, 25);
            }, 25);
        }, 35);
    }

    sendCtrlKeySequence(keysym, keyName) {
        if (!this.rfb) return;
        const ctrl = 0xffe3;
        try {
            this.rfb.sendKey(ctrl, 'ControlLeft', true);
            setTimeout(() => {
                if (!this.rfb) return;
                this.rfb.sendKey(keysym, keyName, true);
                setTimeout(() => {
                    if (!this.rfb) return;
                    this.rfb.sendKey(keysym, keyName, false);
                    setTimeout(() => {
                        if (!this.rfb) return;
                        if (this._isPhysicalCtrlDown || this.modifiers['Ctrl']) {
                            this.rfb.sendKey(ctrl, 'ControlLeft', true);
                        } else {
                            this.rfb.sendKey(ctrl, 'ControlLeft', false);
                        }
                    }, 20);
                }, 25);
            }, 25);
        } catch (e) {
            console.warn('[VNC] Error sending Ctrl key sequence:', e);
        }
    }

    notifyClipboardAction(msg, type = 'info') {
        const now = Date.now();
        if (this._lastToastMsg === msg && (now - (this._lastToastTime || 0)) < 2500) {
            return;
        }
        this._lastToastMsg = msg;
        this._lastToastTime = now;
        if (window.Toast && typeof window.Toast[type] === 'function') {
            window.Toast[type](msg);
        }
    }

    handlePastedText(text) {
        if (!text || !this.rfb) return;

        const now = Date.now();
        // Cegah eksekusi duplikat dalam 120ms jika teks sama persis (misal overlap event)
        if (this._lastPasteTimestamp && (now - this._lastPasteTimestamp < 120) && this.lastRemoteClipboard === text) {
            return;
        }
        this._lastPasteTimestamp = now;

        this.lastRemoteClipboard = text;
        this._lastSentHostText = text;

        // 1. Selalu kirim teks ke clipboard remote VNC via RFB ClientCutText
        this.sendClipboard(text);

        // 2. Sinkronkan ke input text di drawer/modal jika sedang terbuka
        const sendInputs = [
            document.getElementById('vnc-clipboard-send-text'),
            document.getElementById('modal-vnc-clip-send')
        ];
        sendInputs.forEach(inp => { if (inp) inp.value = text; });

        this.notifyClipboardAction('📋 Ditempel dari clipboard host ke remote', 'success');

        // 3. Picu simulasi Ctrl+V yang aman di remote machine
        this.executePasteSequence();
    }

    async pasteHostClipboardToRemote() {
        if (!this.rfb) return false;
        let text = '';
        if (navigator.clipboard && navigator.clipboard.readText) {
            try {
                text = await navigator.clipboard.readText();
            } catch (err) {
                // Ignore failure
            }
        }

        if (text) {
            this.handlePastedText(text);
            return true;
        } else {
            // Jika readText diblokir izin browser, fokuskan bridge untuk menangkap paste native
            if (this.bridgeEl) {
                this.bridgeEl.focus();
                this.bridgeEl.select();
            }
            this.sendCtrlKeySequence(0x0076, 'KeyV');
            return false;
        }
    }

    async copyTextToHost(text, showToast = true) {
        if (!text) return false;
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (err) {
                // Fallback di bawah jika navigator.clipboard gagal
            }
        }

        if (!copied) {
            try {
                const activeBefore = document.activeElement;
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.left = '0';
                ta.style.top = '0';
                ta.style.opacity = '0.01';
                ta.style.pointerEvents = 'none';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                copied = document.execCommand('copy');
                document.body.removeChild(ta);

                // Kembalikan fokus ke canvas agar browser mengirimkan event keyup ke noVNC
                if (this.rfb) {
                    try { this.rfb.focus(); } catch (e) { }
                } else if (activeBefore && typeof activeBefore.focus === 'function') {
                    try { activeBefore.focus(); } catch (e) { }
                }
            } catch (e) {
                console.warn('[VNC] execCommand copy fallback failed:', e);
            }
        }

        if (copied && showToast) {
            this.notifyClipboardAction('📋 Teks dari Remote disalin ke clipboard Host/HP', 'success');
        }
        return copied;
    }

}
window.VNCSession = VNCSession;
