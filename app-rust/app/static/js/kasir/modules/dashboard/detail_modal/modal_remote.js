/**
 * Dashboard Detail Modal - Remote Control & VNC Viewer Sub-module
 * Menangani embedded VNC RFB viewer, streaming, fullscreen screenshot preview, dan clipboard sync.
 */
(function () {
    const ns = window.__TM_ModalRemote = window.__TM_ModalRemote || {};
    window.DashboardModalRemote = {
        viewFullscreen: ns.viewFullscreen,
        openRemoteView: ns.openRemoteView,
        waitForVncProxy: ns.waitForVncProxy,
        startRemote: ns.startRemote,
        _resetRemoteUi: ns._resetRemoteUi,
        disconnectRemote: ns.disconnectRemote,
        stopRemote: ns.stopRemote,
        toggleScale: ns.toggleScale,
        toggleFullscreen: ns.toggleFullscreen,
        toggleVirtualKeyboard: ns.toggleVirtualKeyboard,
        switchKeyboardLayout: ns.switchKeyboardLayout,
        toggleModifier: ns.toggleModifier,
        sendSpecialKey: ns.sendSpecialKey,
        sendShortcutPreset: ns.sendShortcutPreset,
        toggleClipboardModal: ns.toggleClipboardModal,
        pasteHostToInput: ns.pasteHostToInput,
        sendClipboardToRemote: ns.sendClipboardToRemote,
        copyReceivedToHost: ns.copyReceivedToHost,
        pasteHostClipboardDirect: ns.pasteHostClipboardDirect,
        copyRemoteClipboardDirect: ns.copyRemoteClipboardDirect
    };
})();

// Global window event listeners for cleaning up active VNC streaming
window.addEventListener('beforeunload', () => {
    if (window.DashboardDetailModal && window.DashboardDetailModal.vncSession && window.DashboardDetailModal.currentPcId) {
        window.DashboardDetailModal.vncSession.disconnect();
        navigator.sendBeacon(`/api/v1/kasir/monitor/vnc_client/${window.DashboardDetailModal.currentPcId}/stop`);
    }
});

window.addEventListener('pagehide', () => {
    if (window.DashboardDetailModal && window.DashboardDetailModal.vncSession && window.DashboardDetailModal.currentPcId) {
        window.DashboardDetailModal.vncSession.disconnect();
        navigator.sendBeacon(`/api/v1/kasir/monitor/vnc_client/${window.DashboardDetailModal.currentPcId}/stop`);
    }
});
