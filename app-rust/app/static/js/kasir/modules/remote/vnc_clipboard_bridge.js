/**
 * VNC Client - Clipboard bridge & container setup (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns, {
        setupBridge(session, container) {
            // Pastikan container memiliki positioning context
            if (getComputedStyle(container).position === 'static') {
                container.style.position = 'relative';
            }

            // Buat bridge textarea di dalam viewport container (bukan off-screen -9999px)
            // Hal ini penting agar Chromium/WebKit mengizinkan event paste native tanpa mengorbankan UI
            if (!session.bridgeEl) {
                session.bridgeEl = document.createElement('textarea');
                session.bridgeEl.id = 'vnc-bridge-' + Math.random().toString(36).substring(2, 8);
                session.bridgeEl.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:1px;opacity:0.01;border:none;margin:0;padding:0;outline:none;background:transparent;color:transparent;overflow:hidden;z-index:10;';
                session.bridgeEl.setAttribute('tabindex', '-1');
                session.bridgeEl.setAttribute('autocomplete', 'off');
                session.bridgeEl.setAttribute('autocorrect', 'off');
                session.bridgeEl.setAttribute('autocapitalize', 'off');
                session.bridgeEl.setAttribute('spellcheck', 'false');
                container.appendChild(session.bridgeEl);

                session._boundBridgePaste = (e) => {
                    let text = '';
                    if (e.clipboardData) {
                        text = e.clipboardData.getData('text/plain') || e.clipboardData.getData('text') || '';
                    }
                    if (!text && session.bridgeEl) {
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
                        session._lastHandledPasteSeqId = session._currentPasteSeqId;
                        session.handlePastedText(text);
                    }
                };
                session.bridgeEl.addEventListener('paste', session._boundBridgePaste, true);
            }
        }
    });
})();
