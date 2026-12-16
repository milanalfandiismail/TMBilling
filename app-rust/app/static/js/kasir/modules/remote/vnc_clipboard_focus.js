/**
 * VNC Client - Window focus/blur clipboard state handlers (submodul VNCSession).
 */
(function () {
    const ns = window.__TMVncClipboard = window.__TMVncClipboard || { methods: {} };
    ns.methods = ns.methods || {};

    Object.assign(ns, {
        bindWindowFocus(session) {
            // Reset flag copy remote saat window host mendapatkan fokus kembali dari luar
            session._boundWindowFocus = () => {
                session._isRemoteFileFolder = false;
            };
            window.addEventListener('focus', session._boundWindowFocus);
        },

        bindWindowBlur(session) {
            // Lepas modifier jika window browser kehilangan fokus (alt-tab, switch window, etc.)
            session._boundWindowBlur = () => {
                session._isPhysicalCtrlDown = false;
                session._isRemoteFileFolder = false;
                if (session._potentialCopyTimer) {
                    clearTimeout(session._potentialCopyTimer);
                    session._potentialCopyTimer = null;
                }
                if (!session.modifiers['Ctrl'] && session.rfb) {
                    try {
                        session.rfb.sendKey(0xffe3, 'ControlLeft', false);
                        session.rfb.sendKey(0xffe4, 'ControlRight', false);
                    } catch (e) { }
                }
            };
            window.addEventListener('blur', session._boundWindowBlur);
        }
    });
})();
