/**
 * VNC Client - Native window paste handler (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns, {
        bindWindowPaste(session) {
            // Native paste event on window (menangkap paste jika canvas/container/bridge aktif)
            session._boundWindowPaste = (e) => {
                if (!session.rfb) return;
                const cont = session.options.vncContainer;
                if (!cont || cont.offsetParent === null) return;

                const activeEl = document.activeElement;
                const isOtherUIInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl !== session.bridgeEl;
                if (isOtherUIInput) return;

                // Jika sedang menempel file/folder di remote, biarkan native
                if (session._isRemoteFileFolder) return;

                let text = '';
                if (e.clipboardData) {
                    text = e.clipboardData.getData('text/plain') || e.clipboardData.getData('text') || '';
                }
                if (!text && session.bridgeEl && session.bridgeEl.value) {
                    text = session.bridgeEl.value;
                }
                if (session.bridgeEl) {
                    session.bridgeEl.value = '';
                    try { session.bridgeEl.blur(); } catch (err) { }
                }
                if (session.rfb) {
                    try { session.rfb.focus(); } catch (err) { }
                }

                if (text) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (session._currentPasteSeqId && session._lastHandledPasteSeqId === session._currentPasteSeqId) {
                        return;
                    }
                    session._lastHandledPasteSeqId = session._currentPasteSeqId;
                    session.handlePastedText(text);
                }
            };
            window.addEventListener('paste', session._boundWindowPaste, true);
        }
    });
})();
