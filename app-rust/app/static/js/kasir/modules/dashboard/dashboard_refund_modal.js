/**
 * Dashboard - Refund Modal Sub-module
 * Menangani modal kalkulasi pengembalian (refund) sisa waktu paket tamu dan member.
 */
(function () {
    window.__TM_DashboardRefundModalParts = window.__TM_DashboardRefundModalParts || {};
    Object.assign(window.__TM_DashboardRefundModalParts, {
    attachEvents() {
        if (window.DashboardSelection) {
            window.DashboardSelection.init();
        }
    },
    });
    window.Dashboard = window.Dashboard || {};
    Object.assign(window.Dashboard, window.__TM_DashboardRefundModalParts);
})();
