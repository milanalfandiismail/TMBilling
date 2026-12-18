/**
 * VNC Client - lifecycle (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncCore = window.__TMVncCore || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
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
    },

    updateResolutionInfo() {
        if (!this.rfb) return;
        const w = this.rfb._fbWidth || (this.rfb._display ? this.rfb._display._fbWidth : 0);
        const h = this.rfb._fbHeight || (this.rfb._display ? this.rfb._display._fbHeight : 0);
        if (w > 0 && h > 0) {
            this.remoteResolution = { width: w, height: h };
            this.options.onResolution(w, h);
        }
    },

    sendClipboard(text) {
        if (!this.rfb) return false;
        try {
            this.rfb.clipboardPasteFrom(text);
            return true;
        } catch (e) {
            console.error('[VNC] Error sending clipboard to remote:', e);
            return false;
        }
    },

    getRemoteClipboard() {
        return this.lastRemoteClipboard || '';
    },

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
    });
})();
