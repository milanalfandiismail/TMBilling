/**
 * VNC Client - UI Modal Dialog & Toolbar Orchestrator
 * Facade; submodul vnc_client_*.js harus dimuat sebelum file ini.
 */
(function () {
    const ns = window.__TMVncClient || { methods: {} };
    const VNCClient = Object.assign({
        rfb: null,
        scaleFactor: true,
        RFBClass: null,
        session: null,
        keyboardLayout: 'letters',
        shiftActive: false,
        remoteResolution: { width: 0, height: 0 },
        lastReceivedClipboard: ''
    }, ns.methods || {});

    window.VNCSession = VNCSession;
    window.VNCClient = VNCClient;

    document.addEventListener('DOMContentLoaded', () => {
        VNCClient.getRFB();
        VNCClient.load();
    });
})();
