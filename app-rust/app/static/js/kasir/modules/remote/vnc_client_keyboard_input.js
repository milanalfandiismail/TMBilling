/**
 * VNC Client - Virtual keyboard input and shortcuts
 */
(function () {
    const ns = window.__TMVncClient = window.__TMVncClient || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
        bindVirtualKeyEvents(btn, charOrKeyInfo) {
            let keysym;
            let isChar = false;
            let charVal = '';
    
            if (typeof charOrKeyInfo === 'string') {
                isChar = true;
                charVal = this.shiftActive && this.keyboardLayout === 'letters' ? charOrKeyInfo.toUpperCase() : charOrKeyInfo;
                keysym = charVal.charCodeAt(0);
            } else {
                if (charOrKeyInfo.keysym) {
                    keysym = charOrKeyInfo.keysym;
                } else if (charOrKeyInfo.action === 'shift') {
                    btn.onclick = (e) => {
                        e.preventDefault();
                        this.toggleKeyboardShift();
                    };
                    btn.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
                    return;
                } else if (charOrKeyInfo.action === 'backspace') keysym = 0xff08;
                else if (charOrKeyInfo.action === 'tab') keysym = 0xff09;
                else if (charOrKeyInfo.action === 'space') keysym = 0x0020;
                else if (charOrKeyInfo.action === 'enter') keysym = 0xff0d;
                else if (charOrKeyInfo.action === 'esc') keysym = 0xff1b;
            }
    
            const handlePress = (e) => {
                e.preventDefault();
                if (!this.session) return;
                btn.classList.add('bg-neutral-200', 'text-black', 'border-white');
                btn.classList.remove('bg-[#141414]', 'text-neutral-200', 'border-[#222]', 'bg-[#222]');
                this.session.sendKey(keysym, null, true);
            };
    
            const handleRelease = (e) => {
                e.preventDefault();
                if (!this.session) return;
                btn.classList.remove('bg-neutral-200', 'text-black', 'border-white');
                if (typeof charOrKeyInfo !== 'string' && charOrKeyInfo.style && charOrKeyInfo.style.includes('bg-[#222]')) {
                    btn.classList.add('bg-[#222]', 'text-neutral-200', 'border-[#222]');
                } else {
                    btn.classList.add('bg-[#141414]', 'text-neutral-200', 'border-[#222]');
                }
                this.session.sendKey(keysym, null, false);
    
                if (isChar && this.shiftActive && this.keyboardLayout === 'letters') {
                    this.shiftActive = false;
                    this.renderKeyboardKeys();
                }
            };
    
            btn.addEventListener('pointerdown', handlePress);
            btn.addEventListener('pointerup', handleRelease);
            btn.addEventListener('pointerleave', handleRelease);
            btn.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
        },

        toggleModifier(modKey) {
            if (!this.session) return;
            const normalizedKey = modKey.charAt(0).toUpperCase() + modKey.slice(1).toLowerCase();
            const active = this.session.toggleModifier(modKey);
    
            const btn = document.getElementById(`vnc-key-${normalizedKey.toLowerCase()}`);
            if (btn) {
                if (active) {
                    btn.className = 'flex-1 py-1.5 bg-neutral-200 border border-white text-black text-[10px] font-bold rounded transition-colors shadow-sm';
                } else {
                    btn.className = 'flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors';
                }
            }
        },

        releaseAllModifiers() {
            if (this.session) {
                this.session.releaseAllModifiers();
                const keys = ['Ctrl', 'Alt', 'Win', 'Shift'];
                keys.forEach(key => {
                    const btn = document.getElementById(`vnc-key-${key.toLowerCase()}`);
                    if (btn) {
                        btn.className = 'flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors';
                    }
                });
            }
        },

        sendSpecialKey(keysym) {
            if (this.session) {
                this.session.sendKey(keysym, null, true);
                this.session.sendKey(keysym, null, false);
            }
        },

        sendShortcutPreset(preset) {
            if (!this.session) return;
            if (preset === 'Win+R') {
                this.session.sendKey(0xffeb, null, true);
                this.session.sendKey('r'.charCodeAt(0), null, true);
                this.session.sendKey('r'.charCodeAt(0), null, false);
                this.session.sendKey(0xffeb, null, false);
            } else if (preset === 'Win+D') {
                this.session.sendKey(0xffeb, null, true);
                this.session.sendKey('d'.charCodeAt(0), null, true);
                this.session.sendKey('d'.charCodeAt(0), null, false);
                this.session.sendKey(0xffeb, null, false);
            } else if (preset === 'Alt+Tab') {
                this.session.sendKey(0xffe9, null, true);
                this.session.sendKey(0xff09, null, true);
                this.session.sendKey(0xff09, null, false);
                this.session.sendKey(0xffe9, null, false);
            } else if (preset === 'Alt+F4') {
                this.session.sendKey(0xffe9, null, true);
                this.session.sendKey(0xffbe, null, true);
                this.session.sendKey(0xffbe, null, false);
                this.session.sendKey(0xffe9, null, false);
            }
        },
    });
})();
