/**
 * VNC Client - Clipboard keyboard shortcuts (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns, {
        bindKeyDown(session) {
            // Listener keydown pada WINDOW (capture phase):
            // Kunci keberhasilan: intersep Ctrl+V tanpa mengganggu shortcut Ctrl lainnya (Ctrl+A, Ctrl+C, dll.)
            session._boundKeyDown = (e) => {
                if (!session.rfb) return;

                const cont = session.options.vncContainer;
                if (!cont || cont.offsetParent === null) return;

                // Jangan intersep jika user sedang mengetik di input / textarea form UI lain (misal modal password, search, dll.)
                const activeEl = document.activeElement;
                const isOtherUIInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl !== session.bridgeEl;
                if (isOtherUIInput) return;

                // Catat status tombol fisik Ctrl dan pastikan remote menerima sinyal Ctrl aktif
                if (e.ctrlKey || e.key === 'Control' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
                    session._isPhysicalCtrlDown = true;
                    if (session.rfb && !session.modifiers['Ctrl']) {
                        try {
                            session.rfb.sendKey(0xffe3, 'ControlLeft', true);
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
                    session.lastCtrlCTime = Date.now();
                    session._isRemoteFileFolder = false;
                    if (session._potentialCopyTimer) clearTimeout(session._potentialCopyTimer);

                    // Jika remote tidak mengirimkan teks clipboard dalam 200ms,
                    // berarti yang disalin di Windows Explorer remote adalah file/folder
                    session._potentialCopyTimer = setTimeout(() => {
                        session._isRemoteFileFolder = true;
                    }, 200);

                    // Safety release: jika event keyup Ctrl terlewat saat operasi copy di browser/OS,
                    // pastikan modifier Ctrl dilepaskan di remote HANYA jika fisik Ctrl tidak lagi ditekan
                    setTimeout(() => {
                        if (session.rfb && !session._isPhysicalCtrlDown && !session.modifiers['Ctrl']) {
                            try {
                                session.rfb.sendKey(0xffe3, 'ControlLeft', false);
                                session.rfb.sendKey(0xffe4, 'ControlRight', false);
                            } catch (err) { }
                        }
                    }, 250);
                } else if (isV) {
                    const isExplicitHostPaste = e.shiftKey || e.altKey;

                    // Jika user baru saja menyalin file/folder di remote (bukan teks):
                    // Biarkan Ctrl+V diteruskan secara native ke OS remote agar file/folder di-paste!
                    if (!isExplicitHostPaste && session._isRemoteFileFolder) {
                        session._isRemoteFileFolder = false;
                        return;
                    }

                    session._isRemoteFileFolder = false;

                    // Intersep Ctrl+V untuk menempelkan teks dari host ke remote secara otomatis
                    e.stopImmediatePropagation();

                    const actionId = ++session._pasteSeqId;
                    session._currentPasteSeqId = actionId;

                    // Siapkan bridgeEl agar siap menangkap paste secara native
                    if (session.bridgeEl) {
                        session.bridgeEl.value = '';
                        try {
                            session.bridgeEl.focus();
                            session.bridgeEl.select();
                        } catch (err) { }
                    }

                    // Cadangan timeout 35ms: HANYA dieksekusi jika bridge paste TIDAK tertangkap oleh event paste native
                    setTimeout(async () => {
                        if (session._lastHandledPasteSeqId === actionId) {
                            return;
                        }
                        session._lastHandledPasteSeqId = actionId;

                        let text = session.bridgeEl ? session.bridgeEl.value : '';
                        if (session.bridgeEl) {
                            session.bridgeEl.value = '';
                            try { session.bridgeEl.blur(); } catch (e) { }
                        }
                        if (session.rfb) {
                            try { session.rfb.focus(); } catch (e) { }
                        }
                        if (!text && navigator.clipboard && navigator.clipboard.readText) {
                            try {
                                text = await navigator.clipboard.readText();
                            } catch (err) {
                                Toast.warning("Browser tidak mengizinkan baca clipboard. Gunakan Ctrl+V manual di layar remote.");
                            }
                        }
                        if (text) {
                            session.handlePastedText(text);
                        } else {
                            session.executePasteSequence();
                        }
                    }, 35);
                    return;
                } else {
                    // Untuk shortcut Ctrl lainnya (seperti Ctrl+A, Ctrl+Z, dll.):
                    // Pastikan remote menerima sinyal Ctrl aktif dan kembalikan fokus ke canvas jika perlu
                    if (session.rfb) {
                        try {
                            session.rfb.sendKey(0xffe3, 'ControlLeft', true);
                        } catch (err) { }
                    }
                    if (session.bridgeEl && document.activeElement === session.bridgeEl) {
                        try { session.bridgeEl.blur(); } catch (e) { }
                        try { session.rfb.focus(); } catch (e) { }
                    }
                }
            };
            window.addEventListener('keydown', session._boundKeyDown, true);
        }
    });
})();
