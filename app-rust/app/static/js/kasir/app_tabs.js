// App page title, tab loading, show/logout
(function () {
    window.__TM_AppParts = window.__TM_AppParts || {};
    Object.assign(window.__TM_AppParts, {
    updatePageTitle(tab) {
        const titles = {
            dash: 'Dashboard', pc: 'Unit PC', paket: 'Paket', member: 'Member',
            grup: 'Grup', arsip: 'Data Diarsipkan', game: 'Kelola Game & Aplikasi', game_management: 'Kelola Game & Aplikasi', laporan: 'Laporan Omzet Billing', laporan_menu: 'Laporan Omzet Kantin / F&B', log: 'Log Aktivitas Sistem',
            monitor: 'Hardware Monitor', hardware_checker: 'Hardware Checker', maintenance: 'Perawatan PC', laporan_maintenance: 'Laporan Perawatan', blackout: 'Pemulihan Mati Lampu', screenshot: 'Screenshot Monitor',
            uptime: 'Uptime Tracker',
            user: 'Kelola User', shift_history: 'Riwayat Serah Terima Shift', user_logs: 'Log & Audit Staff', settings: 'Pengaturan', struk: 'Riwayat',
            menu: 'Kantin / POS F&B', menu_stock_log: 'Log & Riwayat Stok Menu (F&B)', tournament: 'Manajemen Turnamen', catatan: 'Catatan',
            settings_general: 'Pengaturan Umum & Keamanan',
            settings_payment: 'Metode Pembayaran',
            settings_kiosk: 'Info Warnet & Kiosk',
            settings_tv: 'TV Signage Display',
            whitelist_ip: 'Pengaturan Whitelist IP',
            settings_cloud_backup: 'Cloud Backup',
            settings_local_backup: 'Berkas Backup Lokal',
            settings_db_cleanup: 'Pembersihan Database',
            settings_scheduler: 'Auto Scheduler',
            settings_migration: 'Migrasi & Update',
            settings_db_migration: 'Migrasi Database',
            analytics: 'Analytics Owner',
            plugins: 'Plugins & Ekstensi',
            mikrotik: 'MikroTik Hotspot'
        };

        const titleEl = document.getElementById('page-title');
        if (titleEl) titleEl.innerText = titles[tab] || 'Panel';
    },
    async loadTab(tab) {
        // Close modal on tab change
        const modal = document.getElementById('modal');
        if (modal && !modal.classList.contains('hidden')) {
            Modal.close();
        }
        if (tab.startsWith('settings_') || tab === 'whitelist_ip') {
            if (tab === 'settings_tv') {
                if (typeof Settings !== 'undefined') {
                    await Settings.load(true);
                    Settings.switchSubTab('kiosk');
                    if (typeof Settings.switchKioskPill === 'function') {
                        Settings.switchKioskPill('tv');
                    }
                }
                return;
            }
            const sub = tab === 'whitelist_ip' ? 'whitelist_ip' : tab.replace('settings_', '');
            if (typeof Settings !== 'undefined') {
                await Settings.load(true);
                Settings.switchSubTab(sub);
            }
            return;
        }
        switch (tab) {
            case 'dashboard':
            case 'dash': await Dashboard.load(); break;
            case 'pc': await PC.load(); break;
            case 'paket': await Paket.load(); break;
            case 'member': await Member.load(); break;
            case 'laporan': await Laporan.load(); break;
            case 'laporan_menu': if (typeof LaporanMenu !== 'undefined') await LaporanMenu.load(); break;
            case 'log': await Log.load(); break;
            case 'grup': await Grup.load(); break;
            case 'game':
            case 'game_management': if (typeof GameManagement !== 'undefined') await GameManagement.init(); break;
            case 'monitor': if (typeof Monitor !== 'undefined') await Monitor.load(); break;
            case 'server_statistic':
                if (typeof ServerMonitor !== 'undefined') {
                    ServerMonitor.fetchMetrics();
                    ServerMonitor.checkLHMStatus();
                }
                break;
            case 'hardware_checker': if (typeof HardwareChecker !== 'undefined') await HardwareChecker.load(); break;
            case 'maintenance': if (typeof Maintenance !== 'undefined') await Maintenance.init(); break;
            case 'laporan_maintenance': if (typeof LaporanMaintenance !== 'undefined') await LaporanMaintenance.init(); break;
            case 'screenshot': if (typeof Screenshot !== 'undefined') Screenshot.init(); break;
            case 'uptime': if (typeof UptimeTracker !== 'undefined') await UptimeTracker.init(); break;
            case 'blackout': await Blackout.load(); break;
            case 'user': if (typeof User !== 'undefined') await User.load(); break;
            case 'arsip': if (typeof Arsip !== 'undefined') await Arsip.load(); break;
            case 'shift_history':
                if (typeof Shift !== 'undefined') {
                    await Shift.loadHistoryKasirList();
                    await Shift.loadHistory();
                }
                break;
            case 'user_logs': if (typeof Shift !== 'undefined') await Shift.loadUserLogs(); break;
            case 'struk': if (typeof Struk !== 'undefined') await Struk.init(); break;
            case 'settings': if (typeof Settings !== 'undefined') await Settings.load(); break;
            case 'menu': if (typeof Menu !== 'undefined') await Menu.load(); break;
            case 'menu_stock_log': if (typeof MenuStockLog !== 'undefined') await MenuStockLog.load(); break;
            case 'tournament': if (typeof Tournament !== 'undefined') await Tournament.load(); break;
            case 'catatan': if (typeof Catatan !== 'undefined') await Catatan.loadNotes(); break;
            case 'analytics': if (typeof OwnerAnalytics !== 'undefined') await OwnerAnalytics.load(); break;
            case 'mikrotik': if (typeof MikrotikModule !== 'undefined') MikrotikModule.init(); break;
            case 'remote_server': if (typeof VNCClient !== 'undefined') await VNCClient.load(); break;

        }
    },
    showTab(tab) { this.switchTab(tab); },
    async logout() {
        Modal.confirm('Yakin ingin logout?', async () => {
            try {
                await API.auth.logout();
                window.location.href = '/kasir/login';
            } catch (err) {
                Toast.error('Logout gagal');
            }
        });
    },
    });
})();
