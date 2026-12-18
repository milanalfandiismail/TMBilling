/**
 * VNC Client - clipboard actions (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncCore = window.__TMVncCore || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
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
    },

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
    },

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
    });
})();
