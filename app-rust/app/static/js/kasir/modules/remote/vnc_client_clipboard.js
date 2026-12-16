/**
 * VNC Client - Clipboard modal actions
 */
(function () {
    const ns = window.__TMVncClient = window.__TMVncClient || { methods: {} };
    ns.methods = ns.methods || {};
    Object.assign(ns.methods, {
        toggleClipboardModal() {
            const modal = document.getElementById('vnc-clipboard-modal');
            if (!modal) return;
            const isHidden = modal.classList.contains('hidden');
            if (isHidden) {
                modal.classList.remove('hidden');
                const sendInput = document.getElementById('vnc-clipboard-send-text');
                if (sendInput) {
                    sendInput.focus();
                    if (!sendInput.value && navigator.clipboard && navigator.clipboard.readText) {
                        navigator.clipboard.readText().then(t => {
                            if (t && !sendInput.value) sendInput.value = t;
                        }).catch(() => { });
                    }
                }
                const recInput = document.getElementById('vnc-clipboard-received-text');
                if (recInput && this.session) {
                    recInput.value = this.session.getRemoteClipboard() || this.lastReceivedClipboard || '';
                }
            } else {
                modal.classList.add('hidden');
            }
        },
    
        async pasteHostToInput() {
            const sendInput = document.getElementById('vnc-clipboard-send-text');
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
                    console.warn('[VNC] Gagal membaca clipboard host:', e);
                }
            }
            Toast.info('Gunakan Ctrl+V atau tahan dan tempel secara manual');
            sendInput.focus();
        },
    
        sendClipboardToRemote() {
            if (!this.session) {
                Toast.error('VNC belum terhubung');
                return;
            }
            const sendInput = document.getElementById('vnc-clipboard-send-text');
            const text = sendInput ? sendInput.value : '';
            if (!text) {
                Toast.warning('Ketik atau tempel teks terlebih dahulu');
                if (sendInput) sendInput.focus();
                return;
            }
            // Kirim teks dan langsung paste ke remote host
            this.session.handlePastedText(text);
            Toast.success('Teks terkirim & ditempel ke Remote Host!');
        },
    
        async copyReceivedToHost() {
            if (!this.session) {
                Toast.error('VNC belum terhubung');
                return;
            }
            const recInput = document.getElementById('vnc-clipboard-received-text');
            let text = recInput ? recInput.value : (this.session ? this.session.getRemoteClipboard() : '');
    
            // Jika teks masih kosong, kirim sinyal Ctrl+C ke remote host untuk menyalin teks yang sedang aktif/diseleksi
            if (!text) {
                Toast.info('Meminta seleksi teks dari Remote Host (Ctrl+C)...');
                this.session.sendCtrlKeySequence(0x0063, 'KeyC');
                await new Promise(r => setTimeout(r, 200));
                text = this.session.getRemoteClipboard() || this.lastReceivedClipboard || '';
                if (recInput && text) recInput.value = text;
            }
    
            if (!text) {
                Toast.warning('Belum ada teks di remote. Pilih/sorot teks di remote terlebih dahulu, lalu klik tombol ini.');
                return;
            }
    
            const copied = await this.session.copyTextToHost(text, false);
            if (copied) {
                Toast.success('📋 Teks dari Remote Host disalin ke clipboard Host! Silakan Paste (Ctrl+V / Klik Kanan).');
                if (recInput) recInput.value = text;
            } else {
                Toast.info('Silakan salin teks manual dari kotak di bawah');
                if (recInput) {
                    recInput.focus();
                    recInput.select();
                }
            }
        },
    
        async pasteHostClipboardDirect() {
            if (!this.session) {
                Toast.error('VNC belum terhubung');
                return;
            }
            let text = '';
            if (navigator.clipboard && navigator.clipboard.readText) {
                try {
                    text = await navigator.clipboard.readText();
                } catch (e) { }
            }
            if (text) {
                this.session.handlePastedText(text);
                const sendInput = document.getElementById('vnc-clipboard-send-text');
                if (sendInput) sendInput.value = text;
            } else {
                const sendInput = document.getElementById('vnc-clipboard-send-text');
                if (sendInput && sendInput.value) {
                    this.session.handlePastedText(sendInput.value);
                } else {
                    Toast.info('Gunakan Ctrl+V di dalam layar remote atau tempel manual di kotak input');
                    if (sendInput) sendInput.focus();
                }
            }
        },
    
        async copyRemoteClipboardDirect() {
            if (!this.session) {
                Toast.error('VNC belum terhubung');
                return;
            }
            const text = this.session.getRemoteClipboard() || this.lastReceivedClipboard || '';
            if (!text) {
                Toast.warning('Belum ada teks yang disalin dari remote VNC (Gunakan Ctrl+C di remote)');
                return;
            }
            await this.session.copyTextToHost(text, true);
        },
    });
})();
