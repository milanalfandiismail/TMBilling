/**
 * VNC Client - Core RFB Session & Clipboard
 * Facade; submodul vnc_core_*.js harus dimuat sebelum file ini.
 */
(function () {
    const ns = window.__TMVncCore || { methods: {} };
    class VNCSession {
    constructor(options) {
        this.options = Object.assign({
            screenContainer: null, // DOM element for canvas mount
            vncContainer: null,    // wrapper/container element
            wsUrl: '',
            password: '',
            scaleViewport: true,
            onConnect: () => { },
            onDisconnect: () => { },
            onError: () => { },
            onResolution: () => { }
        }, options);

        this.rfb = null;
        this.scaleFactor = this.options.scaleViewport;
        this.zoomLevel = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.isPinchZooming = false;
        this.modifiers = { Ctrl: false, Alt: false, Win: false, Shift: false };
        this.remoteResolution = { width: 0, height: 0 };
        this.resizeObserver = null;
        this.keyboardLayout = 'letters';
        this.shiftActive = false;
        this.lastRemoteClipboard = '';
        this.onClipboardCallback = this.options.onClipboard || null;
        this._boundKeyDown = null;
        this._boundPasteHandler = null;
        this._lastToastMsg = '';
        this._lastToastTime = 0;
        this._isPhysicalCtrlDown = false;
        this._isPastingSequence = false;
        this._lastPasteTimestamp = 0;
        this._pasteSeqId = 0;
        this._currentPasteSeqId = 0;
        this._lastHandledPasteSeqId = 0;
        this._isRemoteFileFolder = false;
        this._potentialCopyTimer = null;
    }
    }
    Object.assign(VNCSession.prototype, ns.methods || {});
    window.VNCSession = VNCSession;
})();
