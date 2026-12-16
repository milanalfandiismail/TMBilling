/**
 * Shift History & User Audit Logs Sub-module
 * Menangani tabel riwayat shift sebelumnya, filter periode tanggal, dan audit log user kasir.
 */
(function () {
    const ns = window.__TM_ShiftHistory || {};
    window.ShiftHistory = Object.assign({
        _lastHistoryFingerprint: null,
        _lastUserLogsFingerprint: null,
        historyPerPage: 5,
        historyCurrentPage: 1,
        historyTotalPages: 1,
        _lastShifts: [],
        userLogsPerPage: 5,
        userLogsCurrentPage: 1,
        userLogsTotalPages: 1,
        _lastStaffLogs: []
    }, ns.presets, ns.historyRender, ns.historyData, ns.logsRender, ns.logsData);
})();
