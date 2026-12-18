/**
 * VNC Client - Virtual Keyboard Shortcut Presets
 */
window.__TMVncKeyboardShortcuts = {
    sendShortcutPreset(preset) {
        if (preset === 'Win+R') {
            this.sendKey(0xffeb, null, true);
            this.sendKey('r'.charCodeAt(0), null, true);
            this.sendKey('r'.charCodeAt(0), null, false);
            this.sendKey(0xffeb, null, false);
        } else if (preset === 'Win+D') {
            this.sendKey(0xffeb, null, true);
            this.sendKey('d'.charCodeAt(0), null, true);
            this.sendKey('d'.charCodeAt(0), null, false);
            this.sendKey(0xffeb, null, false);
        } else if (preset === 'Alt+Tab') {
            this.sendKey(0xffe9, null, true);
            this.sendKey(0xff09, null, true);
            this.sendKey(0xff09, null, false);
            this.sendKey(0xffe9, null, false);
        } else if (preset === 'Alt+F4') {
            this.sendKey(0xffe9, null, true);
            this.sendKey(0xffbe, null, true);
            this.sendKey(0xffbe, null, false);
            this.sendKey(0xffe9, null, false);
        }
    },

    sendSpecialKey(keysym) {
        this.sendKey(keysym, null, true);
        this.sendKey(keysym, null, false);
    }
};
