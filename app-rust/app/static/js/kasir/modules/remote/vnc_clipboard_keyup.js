/**
 * VNC Client - Clipboard keyup modifier release (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns, {
        bindKeyUp(session) {
            // Listener keyup pada WINDOW (capture phase):
            // Memastikan saat fisik tombol modifier dilepaskan oleh user di mana pun fokus berada,
            // remote VNC SELALU menerima sinyal rilis (up), mencegah Ctrl tersangkut (toggle on terus).
            session._boundKeyUp = (e) => {
                if (!session.rfb) return;

                const cont = session.options.vncContainer;
                if (!cont || cont.offsetParent === null) return;

                const key = e.key ? e.key.toLowerCase() : '';
                const code = e.code || '';

                if (key === 'control' || code === 'ControlLeft' || code === 'ControlRight') {
                    session._isPhysicalCtrlDown = false;
                    if (!session.modifiers['Ctrl']) {
                        try {
                            session.rfb.sendKey(0xffe3, 'ControlLeft', false);
                            session.rfb.sendKey(0xffe4, 'ControlRight', false);
                        } catch (err) { }
                    }
                } else if (key === 'alt' || code === 'AltLeft' || code === 'AltRight') {
                    if (!session.modifiers['Alt']) {
                        try {
                            session.rfb.sendKey(0xffe9, 'AltLeft', false);
                            session.rfb.sendKey(0xffea, 'AltRight', false);
                        } catch (err) { }
                    }
                } else if (key === 'shift' || code === 'ShiftLeft' || code === 'ShiftRight') {
                    if (!session.modifiers['Shift']) {
                        try {
                            session.rfb.sendKey(0xffe1, 'ShiftLeft', false);
                            session.rfb.sendKey(0xffe2, 'ShiftRight', false);
                        } catch (err) { }
                    }
                } else if (key === 'meta' || code === 'MetaLeft' || code === 'MetaRight') {
                    if (!session.modifiers['Win']) {
                        try {
                            session.rfb.sendKey(0xffeb, 'MetaLeft', false);
                            session.rfb.sendKey(0xffec, 'MetaRight', false);
                        } catch (err) { }
                    }
                }
            };
            window.addEventListener('keyup', session._boundKeyUp, true);
        }
    });
})();
