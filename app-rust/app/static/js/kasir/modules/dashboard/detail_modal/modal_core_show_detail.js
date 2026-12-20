(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    ns.showDetail = function (pcId, pcData) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!pcData || !pcData.pc_list) return;
        const pc = pcData.pc_list.find(p => p.id === pcId);
        if (!pc) return;

        if (this.clearScreenshotTimers) this.clearScreenshotTimers();
        this._screenshotToken = (this._screenshotToken || 0) + 1;
        this._screenshotPending = null;
        this._screenshotWaitTimer = null;
        this._lastActionStateKey = null;
        this.currentPcId = pcId;
        this.lastScreenshotTime = pc.screenshot_time || null;
        this.lastScreenshotUrl = pc.screenshot_url || null;

        const isOnline = pc.status_koneksi !== 'offline';
        const sesi = pc.sesi_detail;
        const isAfk = pc.is_afk || sesi?.is_afk;
        const isSystemMode = pc.is_system_mode || pc.status === 'system' || (sesi?.tipe === 'admin' && ((sesi?.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi?.member_nama || '').toUpperCase() === 'SYSTEM'));
        const isAdminMode = !isSystemMode && (pc.is_admin_mode || pc.status === 'admin' || (sesi?.tipe === 'admin'));
        const actionButtonsHtml = this.renderActionButtonsHtml(pc, isOnline, sesi, isAfk, isSystemMode, isAdminMode);
        const tpl = window.__TM_ModalCore;
        const modalHtml = `${tpl.topHtml(pc, isOnline, sesi, isAfk, isSystemMode, isAdminMode, actionButtonsHtml)}${tpl.remoteHtml(pc)}${tpl.footerHtml(pc)}`;

        Modal.show(modalHtml, () => {
            DashboardDetailModal.onModalClose(pc.id);
        });
        this.fetchScreenshotStatus(pc.id);
    };
})();
