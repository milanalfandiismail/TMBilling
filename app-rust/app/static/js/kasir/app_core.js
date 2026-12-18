// App core: init, dashboard polling
(function () {
    window.__TM_AppParts = window.__TM_AppParts || {};
    Object.assign(window.__TM_AppParts, {
    async init() {
        if (window.IS_DOCUMENTATION_PAGE) {
            await this.checkAuth();
            return;
        }
        const loggedIn = await this.checkAuth();
        if (!loggedIn) {
            return;
        }

        this.setupNavigation();
        this.switchTab('dash');
        await Grup.load();
        // Shift Handover load awal
        if (typeof Shift !== 'undefined') await Shift.load(true);
        this.updatePageTitle('dash');

        // Dynamic interval heartbeat untuk Dashboard, Seluruh Tab, dan In-Place Modal Sync
        this.startDashboardPolling();

        // Page Visibility API: kurangi frekuensi polling saat browser minimize / tab background (anti resource thrashing)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.startDashboardPolling(10000); // 10 detik saat tab tersembunyi
            } else {
                this.startDashboardPolling(); // restore normal
                if (this.currentTab === 'dash' || this.currentTab === 'dashboard') {
                    if (typeof Dashboard !== 'undefined') Dashboard.load(true);
                }
            }
        });

        // Session polling sudah di api.js (startSessionCheck)
    },
    startDashboardPolling(customInterval = null) {
        if (this._dashboardTimer) {
            clearInterval(this._dashboardTimer);
            this._dashboardTimer = null;
        }
        const interval = customInterval || ((typeof Dashboard !== 'undefined' && Dashboard.getRefreshInterval) ? Dashboard.getRefreshInterval() : 1000);
        let lastShiftCheck = 0;
        let lastStaticCheck = 0;

        this._dashboardTimer = setInterval(() => {
            const now = Date.now();
            if (typeof Dashboard !== 'undefined' && typeof Dashboard.updateTime === 'function') Dashboard.updateTime();

            // 1. Shift sync: di-throttle ke 60 detik (instan saat aksi buka/tutup shift)
            if (now - lastShiftCheck >= 60000) {
                lastShiftCheck = now;
                if (typeof Shift !== 'undefined') Shift.load(false);
            }

            // 2. Tab-specific live polling:
            // Tab live berjalan setiap tick (1-2s): dashboard, dash, monitor, server_statistic, screenshot
            // Tab statis di-throttle ke 60 detik saat dibiarkan aktif
            const isLiveTab = ['dashboard', 'dash', 'monitor', 'server_statistic', 'screenshot'].includes(this.currentTab);
            if (!isLiveTab) {
                if (now - lastStaticCheck < 60000) {
                    return;
                }
                lastStaticCheck = now;
            }

            // 3. Tab-specific live polling (In-place & Silent, state-preserving across all tabs)
            switch (this.currentTab) {
                case 'dashboard':
                case 'dash':
                    if (typeof Dashboard !== 'undefined') Dashboard.load(true);
                    break;
                case 'pc':
                    if (typeof PC !== 'undefined' && typeof PC.refreshLive === 'function') PC.refreshLive();
                    break;
                case 'paket':
                    if (typeof Paket !== 'undefined' && typeof Paket.refreshLive === 'function') Paket.refreshLive();
                    break;
                case 'member':
                    if (typeof Member !== 'undefined' && typeof Member.refreshLive === 'function') Member.refreshLive();
                    break;
                case 'grup':
                    if (typeof Grup !== 'undefined' && typeof Grup.refreshLive === 'function') Grup.refreshLive();
                    break;
                case 'user':
                    if (typeof User !== 'undefined' && typeof User.refreshLive === 'function') User.refreshLive();
                    break;
                case 'menu':
                    if (typeof Menu !== 'undefined' && typeof Menu.refreshLive === 'function') Menu.refreshLive();
                    break;
                case 'menu_stock_log':
                    if (typeof MenuStockLog !== 'undefined' && typeof MenuStockLog.refreshLive === 'function') MenuStockLog.refreshLive();
                    break;
                case 'tournament':
                    if (typeof Tournament !== 'undefined' && typeof Tournament.refreshLive === 'function') Tournament.refreshLive();
                    break;
                case 'catatan':
                    if (typeof Catatan !== 'undefined' && typeof Catatan.refreshLive === 'function') Catatan.refreshLive();
                    break;
                case 'struk':
                    if (typeof Struk !== 'undefined' && typeof Struk.refreshLive === 'function') Struk.refreshLive();
                    break;
                case 'screenshot':
                    if (typeof Screenshot !== 'undefined' && typeof Screenshot.refreshLive === 'function') Screenshot.refreshLive();
                    break;
                case 'log':
                    if (typeof Log !== 'undefined' && typeof Log.refreshLive === 'function') Log.refreshLive();
                    break;
                case 'monitor':
                    if (typeof Monitor !== 'undefined' && typeof Monitor.refreshLive === 'function') Monitor.refreshLive();
                    break;
                case 'hardware_checker':
                    if (typeof HardwareChecker !== 'undefined' && typeof HardwareChecker.refreshLive === 'function') HardwareChecker.refreshLive();
                    break;
                case 'maintenance':
                    if (typeof Maintenance !== 'undefined' && typeof Maintenance.refreshLive === 'function') Maintenance.refreshLive();
                    break;
                case 'laporan_maintenance':
                    if (typeof LaporanMaintenance !== 'undefined' && typeof LaporanMaintenance.refreshLive === 'function') LaporanMaintenance.refreshLive();
                    break;
                case 'uptime':
                    if (typeof UptimeTracker !== 'undefined' && typeof UptimeTracker.refreshLive === 'function') UptimeTracker.refreshLive();
                    break;
                case 'blackout':
                    if (typeof Blackout !== 'undefined' && typeof Blackout.refreshLive === 'function') Blackout.refreshLive();
                    break;
                case 'laporan':
                    if (typeof Laporan !== 'undefined' && typeof Laporan.refreshLive === 'function') Laporan.refreshLive();
                    break;
                case 'laporan_menu':
                    if (typeof LaporanMenu !== 'undefined' && typeof LaporanMenu.refreshLive === 'function') LaporanMenu.refreshLive();
                    break;
                case 'shift_history':
                case 'user_logs':
                    if (typeof Shift !== 'undefined' && typeof Shift.refreshHistoryLive === 'function') Shift.refreshHistoryLive();
                    break;
                case 'game_management':
                    if (typeof GameManagement !== 'undefined' && typeof GameManagement.refreshLive === 'function') GameManagement.refreshLive();
                    break;
                case 'analytics':
                    if (typeof OwnerAnalytics !== 'undefined' && typeof OwnerAnalytics.refreshLive === 'function') OwnerAnalytics.refreshLive();
                    break;
                case 'mikrotik':
                    if (typeof MikrotikModule !== 'undefined' && typeof MikrotikModule.refreshLive === 'function') MikrotikModule.refreshLive();
                    break;
                case 'server_statistic':
                    if (typeof ServerMonitor !== 'undefined' && typeof ServerMonitor.refreshLive === 'function') ServerMonitor.refreshLive();
                    break;
                case 'settings':
                case 'settings_general':
                case 'settings_payment':
                case 'settings_kiosk':
                case 'settings_tv':
                case 'whitelist_ip':
                case 'settings_cloud_backup':
                case 'settings_local_backup':
                case 'settings_db_cleanup':
                case 'settings_scheduler':
                case 'settings_migration':
                    if (typeof Settings !== 'undefined' && typeof Settings.refreshLive === 'function') Settings.refreshLive();
                    break;
            }
        }, interval);
    },
    restartDashboardPolling() {
        this.startDashboardPolling();
    },
    });
})();
