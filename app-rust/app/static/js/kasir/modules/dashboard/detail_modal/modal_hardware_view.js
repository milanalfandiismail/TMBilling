/**
 * Dashboard Detail Modal - Hardware View & Polling Sub-module
 */
(function () {
    const hw = window.DashboardModalHardware = window.DashboardModalHardware || {};

    Object.assign(hw, {
    showHardwareView(pcId, pcKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        document.getElementById('view-action-menu')?.classList.add('hidden');
        document.getElementById('view-process-list')?.classList.add('hidden');
        document.getElementById('view-remote-client')?.classList.add('hidden');
        document.getElementById('view-hardware-specs')?.classList.remove('hidden');
        document.getElementById('modal-card-main-footer')?.classList.add('hidden');
        
        this.currentHardwarePcId = pcId;
        this.currentHardwarePcKode = pcKode;
        this.loadHardwareData(pcId, pcKode, false);

        if (this._hardwarePollingTimer) clearInterval(this._hardwarePollingTimer);
        this._hardwarePollingTimer = setInterval(() => {
            const hwView = document.getElementById('view-hardware-specs');
            if (hwView && !hwView.classList.contains('hidden') && this.currentPcId && this.currentHardwarePcId === this.currentPcId) {
                this.loadHardwareData(this.currentHardwarePcId, this.currentHardwarePcKode || pcKode, true);
            }
        }, 3000);
    },

    backFromHardware() {
        if (this._hardwarePollingTimer) {
            clearInterval(this._hardwarePollingTimer);
            this._hardwarePollingTimer = null;
        }
        this.currentHardwarePcId = null;
        this.currentHardwarePcKode = null;
        this._lastHwFingerprint = null;
        this._lastHwStructureKey = null;
        this._lastHwData = null;
        this._lastHwPcId = null;

        document.getElementById('view-hardware-specs')?.classList.add('hidden');
        document.getElementById('view-action-menu')?.classList.remove('hidden');
        document.getElementById('modal-card-main-footer')?.classList.remove('hidden');
    },
    });
})();
