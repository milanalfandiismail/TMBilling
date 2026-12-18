(function () {
    const ns = window.__TM_ModalRemote = window.__TM_ModalRemote || {};

    ns.toggleVirtualKeyboard = function () {
        if (this.vncSession) {
            this.vncSession.toggleVirtualKeyboard('modal-vnc-virtual-keyboard', 'modal-');
        }
    };

    ns.switchKeyboardLayout = function (layout) {
        if (this.vncSession) {
            this.vncSession.switchKeyboardLayout(layout, 'modal-');
        }
    };

    ns.toggleModifier = function (modKey) {
        if (this.vncSession) {
            const active = this.vncSession.toggleModifier(modKey);
            const btn = document.getElementById(`modal-key-${modKey.toLowerCase()}`);
            if (btn) {
                if (active) {
                    btn.classList.add('bg-neutral-200', 'text-black', 'border-white');
                    btn.classList.remove('bg-[#171717]', 'text-neutral-400', 'border-[#262626]');
                } else {
                    btn.classList.remove('bg-neutral-200', 'text-black', 'border-white');
                    btn.classList.add('bg-[#171717]', 'text-neutral-400', 'border-[#262626]');
                }
            }
        }
    };

    ns.sendSpecialKey = function (keysym) {
        if (this.vncSession) {
            this.vncSession.sendSpecialKey(keysym);
        }
    };

    ns.sendShortcutPreset = function (preset) {
        if (this.vncSession) {
            this.vncSession.sendShortcutPreset(preset);
        }
    };

    ns.toggleClipboardModal = function () {
        const drawer = document.getElementById('modal-vnc-clipboard-drawer');
        if (!drawer) return;
        const isHidden = drawer.classList.contains('hidden');
        if (isHidden) {
            drawer.classList.remove('hidden');
            const sendInput = document.getElementById('modal-vnc-clip-send');
            if (sendInput) {
                sendInput.focus();
                if (!sendInput.value && navigator.clipboard && navigator.clipboard.readText) {
                    navigator.clipboard.readText().then(t => {
                        if (t && !sendInput.value) sendInput.value = t;
                    }).catch(() => {});
                }
            }
            const recInput = document.getElementById('modal-vnc-clip-rec');
            if (recInput && this.vncSession) {
                recInput.value = this.vncSession.getRemoteClipboard() || '';
            }
        } else {
            drawer.classList.add('hidden');
        }
    };

    ns.pasteHostToInput = async function () {
        const sendInput = document.getElementById('modal-vnc-clip-send');
        if (!sendInput) return;
        if (navigator.clipboard && navigator.clipboard.readText) {
            try {
                const t = await navigator.clipboard.readText();
                if (t) {
                    sendInput.value = t;
                    Toast.success('Teks diambil dari clipboard host');
                    return;
                }
            } catch (e) {
                console.warn('[VNC] Gagal baca clipboard:', e);
            }
        }
        Toast.info('Gunakan Ctrl+V atau tahan dan tempel secara manual');
        sendInput.focus();
    };

    ns.sendClipboardToRemote = function () {
        if (!this.vncSession) {
            Toast.error('Remote belum terhubung');
            return;
        }
        const sendInput = document.getElementById('modal-vnc-clip-send');
        const text = sendInput ? sendInput.value : '';
        if (!text) {
            Toast.warning('Ketik atau tempel teks terlebih dahulu');
            if (sendInput) sendInput.focus();
            return;
        }
        this.vncSession.handlePastedText(text);
        Toast.success('Teks terkirim & ditempel di Remote Host');
    };

    ns.copyReceivedToHost = async function () {
        if (!this.vncSession) {
            Toast.error('Remote belum terhubung');
            return;
        }
        const recInput = document.getElementById('modal-vnc-clip-rec');
        let text = recInput ? recInput.value : (this.vncSession ? this.vncSession.getRemoteClipboard() : '');

        if (!text && this.vncSession) {
            Toast.info('Meminta seleksi teks dari Remote Host (Ctrl+C)...');
            this.vncSession.sendCtrlKeySequence(0x0063, 'KeyC');
            await new Promise(r => setTimeout(r, 200));
            text = this.vncSession.getRemoteClipboard() || '';
            if (recInput && text) recInput.value = text;
        }

        if (!text) {
            Toast.warning('Belum ada teks di remote. Pilih/sorot teks di remote terlebih dahulu, lalu klik tombol ini.');
            return;
        }

        const copied = await this.vncSession.copyTextToHost(text, false);
        if (copied) {
            Toast.success('📋 Teks dari Remote Host disalin ke clipboard Host! Silakan Paste (Ctrl+V / Klik Kanan).');
        } else {
            Toast.info('Silakan salin teks manual dari kotak.');
            if (recInput) {
                recInput.focus();
                recInput.select();
            }
        }
    };

    ns.pasteHostClipboardDirect = async function () {
        if (!this.vncSession) {
            Toast.error('Remote PC belum terhubung');
            return;
        }
        let text = '';
        if (navigator.clipboard && navigator.clipboard.readText) {
            try {
                text = await navigator.clipboard.readText();
            } catch (e) {}
        }
        if (text) {
            this.vncSession.handlePastedText(text);
            const sendInput = document.getElementById('modal-vnc-clip-send');
            if (sendInput) sendInput.value = text;
        } else {
            const sendInput = document.getElementById('modal-vnc-clip-send');
            if (sendInput && sendInput.value) {
                this.vncSession.handlePastedText(sendInput.value);
            } else {
                Toast.info('Gunakan Ctrl+V di dalam layar remote atau tempel manual di kotak input');
                if (sendInput) sendInput.focus();
            }
        }
    };

    ns.copyRemoteClipboardDirect = async function () {
        if (!this.vncSession) {
            Toast.error('Remote PC belum terhubung');
            return;
        }
        const text = this.vncSession.getRemoteClipboard() || '';
        if (!text) {
            Toast.warning('Belum ada teks yang disalin dari remote PC (Gunakan Ctrl+C di remote)');
            return;
        }
        await this.vncSession.copyTextToHost(text, true);
    };

})();
