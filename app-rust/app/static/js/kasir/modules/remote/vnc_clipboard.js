/**
 * VNC Client - Clipboard shortcuts, key/pointer modifiers, and focus helpers
 * Facade; submodul vnc_clipboard_*.js harus dimuat sebelum file ini.
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns.methods, {
        setupClipboardShortcuts() {
            const container = this.options.vncContainer;
            if (!container) return;

            ns.setupBridge(this, container);
            ns.bindKeyDown(this);
            ns.bindKeyUp(this);
            ns.bindWindowPaste(this);
            ns.bindWindowFocus(this);
            ns.bindWindowBlur(this);
        },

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
    });

    if (typeof VNCSession !== 'undefined') {
        Object.assign(VNCSession.prototype, {
            setupClipboardShortcuts: ns.methods.setupClipboardShortcuts,
            teardownClipboardShortcuts: ns.methods.teardownClipboardShortcuts,
            sendKey: ns.methods.sendKey,
            toggleModifier: ns.methods.toggleModifier,
            releaseAllModifiers: ns.methods.releaseAllModifiers,
            focus: ns.methods.focus
        });
    }
})();
