/**
 * VNC Client - paste sequence (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncCore = window.__TMVncCore || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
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
    },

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
    },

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
    });
})();
