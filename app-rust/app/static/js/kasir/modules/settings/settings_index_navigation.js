// app/static/js/kasir/modules/settings/settings_index_navigation.js
// Refresh live dan toggle submenu modul Settings.
window.__TMSettingsIndexNavigation = {
    refreshLive() {
        if (typeof App !== 'undefined' && !String(App.currentTab || '').startsWith('settings')) return;
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if (isAppModalOpen) return;
        if (this.currentSubTab === 'branches' && typeof BranchManager !== 'undefined' && typeof BranchManager.refreshLive === 'function') {
            return BranchManager.refreshLive();
        }
    },


    toggleSubmenu() {
        const submenu = document.getElementById('settings-submenu');
        const arrow = document.getElementById('settings-arrow');
        if (submenu) {
            submenu.classList.toggle('hidden');
            if (arrow) {
                if (submenu.classList.contains('hidden')) {
                    arrow.classList.remove('rotate-180');
                } else {
                    arrow.classList.add('rotate-180');
                }
            }
        }
    },
};
