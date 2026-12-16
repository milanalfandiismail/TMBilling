// app/static/js/kasir/modules/dashboard/dashboard_core.js

(function () {
    window.__TM_DashboardParts = window.__TM_DashboardParts || {};
    Object.assign(window.__TM_DashboardParts, {
    toggleSidebar() {
        DashboardSidebar.toggleSidebar();
    },

    async load(isSilent = false) {
        if (this._loading) return;
        this._loading = true;
        const container = document.getElementById('pc-area');
        try {
            if (!this.lastData && !isSilent && container && !document.querySelector('.pc-card-item') && typeof Skeleton !== 'undefined') {
                container.innerHTML = Skeleton.pcCards(12);
            }
            const data = await API.dashboard.pcList();
            if (!data || !data.by_grup) throw new Error('Data format invalid - missing by_grup');
            const oldData = this.lastData;
            this.lastData = data; // Set dulu sebelum render agar renderCompactCard() bisa akses grup_meta saat render pertama
            this._render(data, false, oldData);
            this.updateTime();
            if (data.omzet_billing !== undefined || data.omzet_kantin !== undefined || data.omzet_hari_ini !== undefined) {
                this.updateHeaderOmzet(data.omzet_billing, data.omzet_kantin, data.omzet_hari_ini);
            }
        } catch (err) {
            console.error('[Dashboard] Error:', err);
            if (container && !this.lastData) {
                container.innerHTML = `<div class="text-center py-20 text-red-400 text-sm">Gagal memuat dashboard: ${Utils.escapeHtml(err.message)}<br><button  data-on-click="Dashboard.load" class="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs lg:text-base font-semibold">Coba Lagi</button></div>`;
            }
        } finally {
            this._loading = false;
        }
    },

    setGrup(grupKey) {
        if (grupKey && grupKey.dataset) grupKey = grupKey.dataset.grup;
        this.activeGrup = grupKey;
        if (this.lastData) {
            this._render(this.lastData, true);
        }
    },

    showDetail(pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this._currentPcId = pcId;
        DashboardDetailModal.showDetail(pcId, this.lastData);
    },

    takeScreenshot(pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        DashboardDetailModal.takeScreenshot(pcId);
    },

    remoteAction(pcId, action, pcKode = '') {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        DashboardDetailModal.remoteAction(pcId, action, pcKode);
    },

    viewFullscreen(imgEl) {
        DashboardDetailModal.viewFullscreen(imgEl);
    },

    showProcesses() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        DashboardProcessMonitor.showProcesses(this._currentPcId);
    },

    backToMenu() {
        DashboardProcessMonitor.backToMenu();
    },

    loadProcesses(pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        DashboardProcessMonitor.loadProcesses(pcId);
    },

    killProcess(pcId, name) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        DashboardProcessMonitor.killProcess(pcId, name);
    },

    async tutupSesi(sesiId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        Modal.confirm('<div class="text-center"><p class="text-xs lg:text-base text-neutral-400 font-bold uppercase tracking-wider">Tutup Sesi Billing?</p><p class="text-[10px] lg:text-base text-neutral-500 mt-1">Sesi transaksi ini akan dihentikan.</p></div>', async () => {
            try {
                await API.sesi.tutup(sesiId);
                Toast.success('Sesi ditutup');
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    pindahSesi(sesiId, tipe, grup) {
        this.pindahPc(sesiId, tipe, grup);
    },

    confirmDragPindah(sesiId, fromKode, toKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const f = Utils.escapeHtml(fromKode || '');
        const t = Utils.escapeHtml(toKode || '');
        Modal.confirm(
            `Pindahkan sesi aktif dari <strong>${f}</strong> ke <strong>${t}</strong>?`,
            async () => {
                try {
                    await API.sesi.pindahPC(sesiId, toKode);
                    Toast.success(`Sesi dipindah ke ${toKode}`);
                    this.load();
                } catch (err) {
                    Toast.error(err.message || 'Gagal memindahkan sesi');
                }
            }
        );
    },
    });
})();
