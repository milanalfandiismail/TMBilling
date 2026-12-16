// App tab switching
(function () {
    window.__TM_AppParts = window.__TM_AppParts || {};
    Object.assign(window.__TM_AppParts, {
    switchTab(tab) {
        if (tab === 'dashboard') tab = 'dash';
        if (tab === 'game') tab = 'game_management';
        let mainTab = tab;
        let subTab = null;

        if (tab.startsWith('settings_') || tab === 'whitelist_ip') {
            if (tab === 'whitelist_ip') {
                mainTab = 'settings';
                subTab = 'whitelist_ip';
            } else {
                mainTab = 'settings';
                subTab = tab.replace('settings_', '');
            }
        }

        // RBAC: Kasir tidak boleh membuka tab admin-only
        const kasirOnlyRestricted = [
            'game', 'game_management',
            'user', 'shift_history', 'user_logs', 'log',
            'server_statistic', 'monitor', 'hardware_checker', 'uptime', 'maintenance', 'screenshot', 'remote_server',
            'settings', 'settings_general', 'settings_payment', 'settings_kiosk', 'settings_tv', 
            'settings_cloudflare_tunnel', 'settings_cloud_backup', 'settings_local_backup', 
            'settings_db_cleanup', 'settings_scheduler', 'settings_migration', 'settings_db_migration', 'whitelist_ip',
            'mikrotik', 'analytics'
        ];
        if (this.user && this.user.role === 'kasir' && kasirOnlyRestricted.includes(tab)) {
            Toast.error('Akses Ditolak: Hanya untuk Admin!');
            tab = 'dash';
            mainTab = 'dash';
            subTab = null;
        }


        document.querySelectorAll('.tab-btn').forEach(btn => {
            const onClick = btn.getAttribute('onclick') || '';
            const dataTab = btn.getAttribute('data-tab') || '';
            
            // Only match if data-tab exactly equals tab
            const matchData = dataTab === tab;
            
            if (matchData) {
                btn.classList.add('bg-neutral-100', 'text-[#050505]', 'font-bold');
                btn.classList.remove('text-neutral-400', 'hover:text-neutral-100', 'hover:bg-[#121212]');
            } else {
                btn.classList.remove('bg-neutral-100', 'text-[#050505]', 'font-bold');
                btn.classList.add('text-neutral-400', 'hover:text-neutral-100', 'hover:bg-[#121212]');
            }
        });

        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        const target = document.getElementById(`tab-${mainTab}`);
        if (target) {
            target.classList.remove('hidden');
            if (mainTab === 'server_statistic') {
                if (typeof ServerMonitor !== 'undefined') ServerMonitor.start();
            } else {
                if (typeof ServerMonitor !== 'undefined') ServerMonitor.stop();
            }
        }

        this.currentTab = tab;
        this.updatePageTitle(tab);
        this.loadTab(tab);

        // Toggle visibility of Header Omzet (hanya tampil di Dashboard pada desktop xl+)
        const omzetHeader = document.getElementById('header-omzet-container');
        if (omzetHeader) {
            if (tab === 'dash') {
                omzetHeader.classList.remove('hidden');
                omzetHeader.classList.add('hidden', 'xl:flex');
            } else {
                omzetHeader.classList.remove('xl:flex');
                omzetHeader.classList.add('hidden');
            }
        }

        // Auto-close sidebar on mobile/tablet after tab selection
        if (window.innerWidth < 1024) {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
                sidebar.classList.add('-translate-x-full');
            }
            if (overlay && !overlay.classList.contains('hidden')) {
                overlay.classList.add('hidden');
            }
        }
    },
    });
})();
