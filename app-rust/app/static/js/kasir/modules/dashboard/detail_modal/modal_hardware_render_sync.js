(function () {
    const parts = window.__DashboardModalHardwareRenderParts = window.__DashboardModalHardwareRenderParts || {};

    parts.syncLive = function (pcList) {
        const modalEl = document.getElementById('pc-detail-modal-card');
        if (!modalEl || !this.currentPcId) return;

        let targetPcList = pcList;
        if (!targetPcList && typeof Dashboard !== 'undefined' && Dashboard.lastData) {
            targetPcList = Dashboard.lastData.pc_list;
        }
        if (!targetPcList || !Array.isArray(targetPcList)) return;

        const pc = targetPcList.find(p => p.id === this.currentPcId);
        if (!pc) return;

        const isOnline = pc.status_koneksi !== 'offline';
        const sesi = pc.sesi_detail;
        const isAfk = pc.is_afk || sesi?.is_afk;
        const isSystemMode = pc.is_system_mode || pc.status === 'system' || (sesi?.tipe === 'admin' && ((sesi?.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi?.member_nama || '').toUpperCase() === 'SYSTEM'));
        const isAdminMode = !isSystemMode && (pc.is_admin_mode || pc.status === 'admin' || (sesi?.tipe === 'admin'));

        // 1. In-place Update Header Mode Badge
        const badgeContainer = document.getElementById('pc-detail-modal-mode-badge');
        if (badgeContainer) {
            badgeContainer.innerHTML = isAfk ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded">🔒 AFK / Istirahat</span>' : (isSystemMode ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded">SYSTEM MODE</span>' : (isAdminMode ? '<span class="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded">ADMIN MODE</span>' : ''));
        }

        // 2. In-place Update Action Buttons Grid (kunci dengan state fingerprint agar 0 flicker pada tombol)
        const actionGrid = document.getElementById('modal-action-buttons-grid');
        const viewActionMenu = document.getElementById('view-action-menu');
        if (actionGrid && viewActionMenu && !viewActionMenu.classList.contains('hidden')) {
            const stateKey = `${pc.status_koneksi}_${isOnline}_${Boolean(sesi)}_${sesi?.id || ''}_${sesi?.kode || ''}_${sesi?.mac || ''}_${Boolean(isAfk)}_${Boolean(isSystemMode)}_${Boolean(isAdminMode)}`;
            if (this._lastActionStateKey !== stateKey) {
                this._lastActionStateKey = stateKey;
                actionGrid.innerHTML = this.renderActionButtonsHtml(pc, isOnline, sesi, isAfk, isSystemMode, isAdminMode);
            }
        }

        // 3. In-place Update Screenshot Preview (delta-check anti-flicker)
        if (!this._screenshotPending && pc.screenshot_time && pc.screenshot_time !== this.lastScreenshotTime) {
            this.lastScreenshotTime = pc.screenshot_time;
            const timeEl = document.getElementById('screenshot-time');
            if (timeEl) timeEl.innerText = pc.screenshot_time;

            const imgEl = document.getElementById('screenshot-img');
            const placeholderEl = document.getElementById('screenshot-placeholder');
            const hintEl = document.getElementById('screenshot-fullscreen-hint');

            if (pc.screenshot_url) {
                const resolvedUrl = window.API ? API.resolveMediaUrl(pc.screenshot_url) : pc.screenshot_url;
                if (imgEl) {
                    imgEl.src = `${resolvedUrl}?t=${Date.now()}`;
                    imgEl.classList.remove('hidden');
                }
                if (placeholderEl) placeholderEl.classList.add('hidden');
                if (hintEl) hintEl.classList.remove('hidden');
            }
        }

        // 4. In-place Update Live Hardware Telemetry jika Tab Hardware Specs sedang aktif
        const hwView = document.getElementById('view-hardware-specs');
        if (hwView && !hwView.classList.contains('hidden') && this.currentPcId) {
            this.loadHardwareData(this.currentPcId, this.currentHardwarePcKode || pc.kode, true);
        }
    };
})();
