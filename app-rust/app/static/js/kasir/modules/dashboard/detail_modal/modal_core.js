/**
 * Dashboard Detail Modal - Core Facade
 * Menangani rendering tombol aksi, pembukaan modal detail PC, dan pembersihan onModalClose.
 */
(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    window.DashboardModalCore = {
        renderActionButtonsHtml: ns.renderActionButtonsHtml,
        showDetail: ns.showDetail,
        fetchScreenshotStatus: ns.fetchScreenshotStatus,
        takeScreenshot: ns.takeScreenshot,
        onModalClose: ns.onModalClose,
        clearScreenshotTimers: ns.clearScreenshotTimers,
        updateScreenshotButton: ns.updateScreenshotButton,
        setScreenshotPending: ns.setScreenshotPending,
        clearScreenshotPending: ns.clearScreenshotPending,
        mulaiHitungMundur: ns.mulaiHitungMundur
    };
})();
