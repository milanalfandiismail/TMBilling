/**
 * Shift Core Sub-module
 * Menangani buka/tutup shift, validasi izin operasional, rekonsiliasi kas, dan cetak handover.
 */
(function () {
    const ns = window.__TM_ShiftCoreParts || {};
    window.ShiftCore = Object.assign(
        { activeShift: null },
        ns.state,
        ns.forceClose,
        ns.buka,
        ns.tutup
    );
})();
