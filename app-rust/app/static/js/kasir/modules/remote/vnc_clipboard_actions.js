/**
 * VNC Client - Key and modifier actions (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns.methods, {
        sendKey(keysym, name, down) {
            if (this.rfb) {
                this.rfb.sendKey(keysym, name, down);
            }
        },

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
        },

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
        },

        focus() {
            if (this.rfb) {
                try { this.rfb.focus(); } catch (e) { }
            }
        }
    });
})();
