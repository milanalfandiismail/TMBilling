Object.defineProperties(VNCSession.prototype, Object.getOwnPropertyDescriptors(class {
    setupClipboardShortcuts() {
        const container = this.options.vncContainer;
        if (!container) return;

        // Pastikan container memiliki positioning context
        if (getComputedStyle(container).position === 'static') {
            container.style.position = 'relative';
        }

        // Buat bridge textarea di dalam viewport container (bukan off-screen -9999px)
        // Hal ini penting agar Chromium/WebKit mengizinkan event paste native tanpa mengorbankan UI
        if (!this.bridgeEl) {
            this.bridgeEl = document.createElement('textarea');
            this.bridgeEl.id = 'vnc-bridge-' + Math.random().toString(36).substring(2, 8);
            this.bridgeEl.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:1px;opacity:0.01;border:none;margin:0;padding:0;outline:none;background:transparent;color:transparent;overflow:hidden;z-index:10;';
            this.bridgeEl.setAttribute('tabindex', '-1');
            this.bridgeEl.setAttribute('autocomplete', 'off');
            this.bridgeEl.setAttribute('autocorrect', 'off');
            this.bridgeEl.setAttribute('autocapitalize', 'off');
            this.bridgeEl.setAttribute('spellcheck', 'false');
            container.appendChild(this.bridgeEl);

            this._boundBridgePaste = (e) => {
                let text = '';
                if (e.clipboardData) {
                    text = e.clipboardData.getData('text/plain') || e.clipboardData.getData('text') || '';
                }
                if (!text && this.bridgeEl) {
                    text = this.bridgeEl.value;
                }
                if (this.bridgeEl) {
                    this.bridgeEl.value = '';
                    try { this.bridgeEl.blur(); } catch (err) { }
                }
                if (this.rfb) {
                    try { this.rfb.focus(); } catch (err) { }
                }
                if (text) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    this._lastHandledPasteSeqId = this._currentPasteSeqId;
                    this.handlePastedText(text);
                }
            };
            this.bridgeEl.addEventListener('paste', this._boundBridgePaste, true);
        }

        // Listener keydown pada WINDOW (capture phase):
        // Kunci keberhasilan: intersep Ctrl+V tanpa mengganggu shortcut Ctrl lainnya (Ctrl+A, Ctrl+C, dll.)
        this._boundKeyDown = (e) => {
            if (!this.rfb) return;

            const cont = this.options.vncContainer;
            if (!cont || cont.offsetParent === null) return;

            // Jangan intersep jika user sedang mengetik di input / textarea form UI lain (misal modal password, search, dll.)
            const activeEl = document.activeElement;
            const isOtherUIInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl !== this.bridgeEl;
            if (isOtherUIInput) return;

            // Catat status tombol fisik Ctrl dan pastikan remote menerima sinyal Ctrl aktif
            if (e.ctrlKey || e.key === 'Control' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
                this._isPhysicalCtrlDown = true;
                if (this.rfb && !this.modifiers['Ctrl']) {
                    try {
                        this.rfb.sendKey(0xffe3, 'ControlLeft', true);
                    } catch (err) { }
                }
            }

            const isCtrlOrCmd = e.ctrlKey || e.metaKey;
            if (!isCtrlOrCmd) return;

            const key = e.key ? e.key.toLowerCase() : '';
            const isV = key === 'v' || e.code === 'KeyV';
            const isC = key === 'c' || e.code === 'KeyC';
            const isX = key === 'x' || e.code === 'KeyX';

            if (isC || isX) {
                this.lastCtrlCTime = Date.now();
                this._isRemoteFileFolder = false;
                if (this._potentialCopyTimer) clearTimeout(this._potentialCopyTimer);

                // Jika remote tidak mengirimkan teks clipboard dalam 200ms,
                // berarti yang disalin di Windows Explorer remote adalah file/folder
                this._potentialCopyTimer = setTimeout(() => {
                    this._isRemoteFileFolder = true;
                }, 200);

                // Safety release: jika event keyup Ctrl terlewat saat operasi copy di browser/OS,
                // pastikan modifier Ctrl dilepaskan di remote HANYA jika fisik Ctrl tidak lagi ditekan
                setTimeout(() => {
                    if (this.rfb && !this._isPhysicalCtrlDown && !this.modifiers['Ctrl']) {
                        try {
                            this.rfb.sendKey(0xffe3, 'ControlLeft', false);
                            this.rfb.sendKey(0xffe4, 'ControlRight', false);
                        } catch (err) { }
                    }
                }, 250);
            } else if (isV) {
                const isExplicitHostPaste = e.shiftKey || e.altKey;

                // Jika user baru saja menyalin file/folder di remote (bukan teks):
                // Biarkan Ctrl+V diteruskan secara native ke OS remote agar file/folder di-paste!
                if (!isExplicitHostPaste && this._isRemoteFileFolder) {
                    this._isRemoteFileFolder = false;
                    return;
                }

                this._isRemoteFileFolder = false;

                // Intersep Ctrl+V untuk menempelkan teks dari host ke remote secara otomatis
                e.stopImmediatePropagation();

                const actionId = ++this._pasteSeqId;
                this._currentPasteSeqId = actionId;

                // Siapkan bridgeEl agar siap menangkap paste secara native
                if (this.bridgeEl) {
                    this.bridgeEl.value = '';
                    try {
                        this.bridgeEl.focus();
                        this.bridgeEl.select();
                    } catch (err) { }
                }

                // Cadangan timeout 35ms: HANYA dieksekusi jika bridge paste TIDAK tertangkap oleh event paste native
                setTimeout(async () => {
                    if (this._lastHandledPasteSeqId === actionId) {
                        return;
                    }
                    this._lastHandledPasteSeqId = actionId;

                    let text = this.bridgeEl ? this.bridgeEl.value : '';
                    if (this.bridgeEl) {
                        this.bridgeEl.value = '';
                        try { this.bridgeEl.blur(); } catch (e) { }
                    }
                    if (this.rfb) {
                        try { this.rfb.focus(); } catch (e) { }
                    }
                    if (!text && navigator.clipboard && navigator.clipboard.readText) {
                        try {
                            text = await navigator.clipboard.readText();
                        } catch (err) {
                            Toast.warning("Browser tidak mengizinkan baca clipboard. Gunakan Ctrl+V manual di layar remote.");
                        }
                    }
                    if (text) {
                        this.handlePastedText(text);
                    } else {
                        this.executePasteSequence();
                    }
                }, 35);
                return;
            } else {
                // Untuk shortcut Ctrl lainnya (seperti Ctrl+A, Ctrl+Z, dll.):
                // Pastikan remote menerima sinyal Ctrl aktif dan kembalikan fokus ke canvas jika perlu
                if (this.rfb) {
                    try {
                        this.rfb.sendKey(0xffe3, 'ControlLeft', true);
                    } catch (err) { }
                }
                if (this.bridgeEl && document.activeElement === this.bridgeEl) {
                    try { this.bridgeEl.blur(); } catch (e) { }
                    try { this.rfb.focus(); } catch (e) { }
                }
            }
        };
        window.addEventListener('keydown', this._boundKeyDown, true);

        // Listener keyup pada WINDOW (capture phase):
        // Memastikan saat fisik tombol modifier dilepaskan oleh user di mana pun fokus berada,
        // remote VNC SELALU menerima sinyal rilis (up), mencegah Ctrl tersangkut (toggle on terus).
        this._boundKeyUp = (e) => {
            if (!this.rfb) return;

            const cont = this.options.vncContainer;
            if (!cont || cont.offsetParent === null) return;

            const key = e.key ? e.key.toLowerCase() : '';
            const code = e.code || '';

            if (key === 'control' || code === 'ControlLeft' || code === 'ControlRight') {
                this._isPhysicalCtrlDown = false;
                if (!this.modifiers['Ctrl']) {
                    try {
                        this.rfb.sendKey(0xffe3, 'ControlLeft', false);
                        this.rfb.sendKey(0xffe4, 'ControlRight', false);
                    } catch (err) { }
                }
            } else if (key === 'alt' || code === 'AltLeft' || code === 'AltRight') {
                if (!this.modifiers['Alt']) {
                    try {
                        this.rfb.sendKey(0xffe9, 'AltLeft', false);
                        this.rfb.sendKey(0xffea, 'AltRight', false);
                    } catch (err) { }
                }
            } else if (key === 'shift' || code === 'ShiftLeft' || code === 'ShiftRight') {
                if (!this.modifiers['Shift']) {
                    try {
                        this.rfb.sendKey(0xffe1, 'ShiftLeft', false);
                        this.rfb.sendKey(0xffe2, 'ShiftRight', false);
                    } catch (err) { }
                }
            } else if (key === 'meta' || code === 'MetaLeft' || code === 'MetaRight') {
                if (!this.modifiers['Win']) {
                    try {
                        this.rfb.sendKey(0xffeb, 'MetaLeft', false);
                        this.rfb.sendKey(0xffec, 'MetaRight', false);
                    } catch (err) { }
                }
            }
        };
        window.addEventListener('keyup', this._boundKeyUp, true);

        // Native paste event on window (menangkap paste jika canvas/container/bridge aktif)
        this._boundWindowPaste = (e) => {
            if (!this.rfb) return;
            const cont = this.options.vncContainer;
            if (!cont || cont.offsetParent === null) return;

            const activeEl = document.activeElement;
            const isOtherUIInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl !== this.bridgeEl;
            if (isOtherUIInput) return;

            // Jika sedang menempel file/folder di remote, biarkan native
            if (this._isRemoteFileFolder) return;

            let text = '';
            if (e.clipboardData) {
                text = e.clipboardData.getData('text/plain') || e.clipboardData.getData('text') || '';
            }
            if (!text && this.bridgeEl && this.bridgeEl.value) {
                text = this.bridgeEl.value;
            }
            if (this.bridgeEl) {
                this.bridgeEl.value = '';
                try { this.bridgeEl.blur(); } catch (err) { }
            }
            if (this.rfb) {
                try { this.rfb.focus(); } catch (err) { }
            }

            if (text) {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (this._currentPasteSeqId && this._lastHandledPasteSeqId === this._currentPasteSeqId) {
                    return;
                }
                this._lastHandledPasteSeqId = this._currentPasteSeqId;
                this.handlePastedText(text);
            }
        };
        window.addEventListener('paste', this._boundWindowPaste, true);

        // Reset flag copy remote saat window host mendapatkan fokus kembali dari luar
        this._boundWindowFocus = () => {
            this._isRemoteFileFolder = false;
        };
        window.addEventListener('focus', this._boundWindowFocus);

        // Lepas modifier jika window browser kehilangan fokus (alt-tab, switch window, etc.)
        this._boundWindowBlur = () => {
            this._isPhysicalCtrlDown = false;
            this._isRemoteFileFolder = false;
            if (this._potentialCopyTimer) {
                clearTimeout(this._potentialCopyTimer);
                this._potentialCopyTimer = null;
            }
            if (!this.modifiers['Ctrl'] && this.rfb) {
                try {
                    this.rfb.sendKey(0xffe3, 'ControlLeft', false);
                    this.rfb.sendKey(0xffe4, 'ControlRight', false);
                } catch (e) { }
            }
        };
        window.addEventListener('blur', this._boundWindowBlur);
    }

    teardownClipboardShortcuts() {
        this._isPhysicalCtrlDown = false;
        if (this._potentialCopyTimer) {
            clearTimeout(this._potentialCopyTimer);
            this._potentialCopyTimer = null;
        }
        this._isRemoteFileFolder = false;
        const container = this.options.vncContainer;
        if (this._boundKeyDown) {
            window.removeEventListener('keydown', this._boundKeyDown, true);
            this._boundKeyDown = null;
        }
        if (this._boundKeyUp) {
            window.removeEventListener('keyup', this._boundKeyUp, true);
            this._boundKeyUp = null;
        }
        if (this._boundWindowPaste) {
            window.removeEventListener('paste', this._boundWindowPaste, true);
            this._boundWindowPaste = null;
        }
        if (this._boundWindowFocus) {
            window.removeEventListener('focus', this._boundWindowFocus);
            this._boundWindowFocus = null;
        }
        if (this._boundWindowBlur) {
            window.removeEventListener('blur', this._boundWindowBlur);
            this._boundWindowBlur = null;
        }
        if (this.bridgeEl) {
            if (this._boundBridgePaste) {
                this.bridgeEl.removeEventListener('paste', this._boundBridgePaste, true);
                this._boundBridgePaste = null;
            }
            if (this.bridgeEl.parentNode) {
                this.bridgeEl.parentNode.removeChild(this.bridgeEl);
            }
            this.bridgeEl = null;
        }
    }

    sendKey(keysym, name, down) {
        if (this.rfb) {
            this.rfb.sendKey(keysym, name, down);
        }
    }

    toggleModifier(modKey) {
        if (!this.rfb) return;
        const normalizedKey = modKey.charAt(0).toUpperCase() + modKey.slice(1).toLowerCase();
        const active = !this.modifiers[normalizedKey];
        this.modifiers[normalizedKey] = active;

        let keysym;
        if (normalizedKey === 'Ctrl') keysym = 0xffe3;
        else if (normalizedKey === 'Alt') keysym = 0xffe9;
        else if (normalizedKey === 'Win') keysym = 0xffeb;
        else if (normalizedKey === 'Shift') keysym = 0xffe1;

        this.rfb.sendKey(keysym, null, active);
        return active;
    }

    releaseAllModifiers() {
        this._isPhysicalCtrlDown = false;
        if (!this.rfb) return;
        const keys = { 'Ctrl': 0xffe3, 'Alt': 0xffe9, 'Win': 0xffeb, 'Shift': 0xffe1 };
        for (const [key, keysym] of Object.entries(keys)) {
            if (this.modifiers[key]) {
                this.rfb.sendKey(keysym, null, false);
                this.modifiers[key] = false;
            }
        }
        try {
            this.rfb.sendKey(0xffe3, 'ControlLeft', false);
            this.rfb.sendKey(0xffe4, 'ControlRight', false);
        } catch (e) { }
    }

    focus() {
        if (this.rfb) {
            try { this.rfb.focus(); } catch (e) { }
        }
    }

}.prototype));
