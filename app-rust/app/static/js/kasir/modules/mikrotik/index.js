/**
 * MikrotikModule - Module for Mikrotik Settings tab
 */

const MikrotikModule = Object.assign(
    { _lastFingerprint: null },
    window.__TMMikrotik.load,
    window.__TMMikrotik.config,
    window.__TMMikrotik.actions
);

// Initialize when tab is shown
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('mikrotik-enabled')) {
        MikrotikModule.init();
    }
});
