(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    ns.onModalClose = function (pcId) {
        this.currentPcId = null;
        this.lastScreenshotTime = null;
        this.lastScreenshotUrl = null;
        this._lastActionStateKey = null;
        this._screenshotToken = (this._screenshotToken || 0) + 1;
        this._screenshotPending = null;
        this._screenshotWaitTimer = null;
        if (this.clearScreenshotTimers) this.clearScreenshotTimers();
        this._screenshotTimer = null;

        if (this._hardwarePollingTimer) {
            clearInterval(this._hardwarePollingTimer);
            this._hardwarePollingTimer = null;
        }
        if (typeof DashboardModalHardware !== 'undefined' && DashboardModalHardware._hardwarePollingTimer) {
            clearInterval(DashboardModalHardware._hardwarePollingTimer);
            DashboardModalHardware._hardwarePollingTimer = null;
        }

        if (typeof DashboardProcessMonitor !== 'undefined' && DashboardProcessMonitor.backToMenu) {
            DashboardProcessMonitor.backToMenu();
        }

        this.currentHardwarePcId = null;
        this.currentHardwarePcKode = null;
        this._lastHwFingerprint = null;
        this._lastHwStructureKey = null;
        this._lastHwData = null;
        this._lastHwPcId = null;

        if (this.vncSession) {
            this.stopRemote(pcId);
        }
    };
})();
