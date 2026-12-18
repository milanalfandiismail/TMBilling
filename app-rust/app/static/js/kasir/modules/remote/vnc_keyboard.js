/**
 * VNC Client - Virtual Onscreen Keyboard & Shortcut Presets
 */
if (typeof VNCSession !== 'undefined') {
    Object.assign(VNCSession.prototype,
        window.__TMVncKeyboardLayouts,
        window.__TMVncKeyboardRender,
        window.__TMVncKeyboardEvents,
        window.__TMVncKeyboardShortcuts
    );
}
