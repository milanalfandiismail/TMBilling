// app/static/js/kasir/modules/settings/settings_index_subtabs.js
// Navigasi sub-tab modul Settings; diekspor ke window.__TMSettingsIndexSubtabs.
window.__TMSettingsIndexSubtabs = {
    switchSubTab(subTab) {
        if (subTab) {
            this.currentSubTab = subTab;
        }
        document.querySelectorAll('.subnav-item').forEach(btn => {
            const onclick = btn.getAttribute('onclick') || '';
            if (onclick.includes(`'${this.currentSubTab}'`)) {
                btn.classList.add('bg-neutral-800', 'text-neutral-100', 'font-bold');
                btn.classList.remove('text-neutral-400', 'hover:text-neutral-100', 'hover:bg-[#121212]');
            } else {
                btn.classList.remove('bg-neutral-800', 'text-neutral-100', 'font-bold');
                btn.classList.add('text-neutral-400', 'hover:text-neutral-100', 'hover:bg-[#121212]');
            }
        });

        document.querySelectorAll('.subtab-content').forEach(el => el.classList.add('hidden'));
        const target = document.getElementById(`subtab-${this.currentSubTab}`);
        if (target) {
            target.classList.remove('hidden');
        }

        // Pembersihan Database — load stats & reset view
        if (this.currentSubTab === 'db_cleanup') {
            if (typeof this.loadDbStats === 'function') {
                this.loadDbStats();
            }
            if (typeof this.switchDbCleanupMobileView === 'function') {
                this.switchDbCleanupMobileView('action');
            }
        }

        // Penjadwalan Otomatis — reset mobile view & update preview
        if (this.currentSubTab === 'scheduler') {
            if (typeof this.switchSchedulerMobileView === 'function') {
                this.switchSchedulerMobileView('backup');
            }
            if (typeof this._updateSchedulerPreview === 'function') {
                this._updateSchedulerPreview();
            }
        }

        // Migrasi Database — reset form pratinjau
        if (this.currentSubTab === 'db_migration') {
            if (typeof DbMigration !== 'undefined') DbMigration.init();
        }
        // Backup & Local files — fetch backup list
        if (this.currentSubTab === 'local_backup' || this.currentSubTab === 'cloud_backup' || this.currentSubTab === 'backup') {
            this.loadBackupFiles();
        }

        // Whitelist IP — render & load data
        if (this.currentSubTab === 'whitelist_ip') {
            this._renderWhitelistIP();
            this._loadWhitelistStatus();
        }

        // Cloudflare Tunnel — load status
        if (this.currentSubTab === 'cloudflare_tunnel') {
            this.loadCloudflareTunnelStatus();
        }

        // Migrasi & Update — init module
        if (this.currentSubTab === 'migration') {
            if (typeof MigrationModule !== 'undefined') {
                MigrationModule.init();
            }
        }

        // Multi-Cabang & API — init module
        if (this.currentSubTab === 'branch') {
            if (typeof BranchManager !== 'undefined') {
                BranchManager.loadMyBranchKey();
                BranchManager.renderBranchesSettingsTable();
            }
        }

        // Paket Update Klien (WarnetAgent) — init module & refresh info
        if (this.currentSubTab === 'client_update') {
            if (typeof SettingsClientUpdate !== 'undefined') {
                SettingsClientUpdate.init();
            }
        }


    },
};
