(function () {
    window.__TM_UserParts = window.__TM_UserParts || {};
    Object.assign(window.__TM_UserParts, {
    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('user-table').classList.toggle('hidden', arsip);
        document.getElementById('user-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('user-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('user-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.onChanged(arsip ? () => {
            this.load(true);
            ArsipList.mount({ res: 'user', container: document.getElementById('user-arsip-list') });
        } : null);
        if (arsip) {
            ArsipList.mount({
                res: 'user',
                container: document.getElementById('user-arsip-list')
            });
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'user') return;
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if (isAppModalOpen) return;
        return this.load(true);
    },

    async load(isSilent = false) {
        const area = document.getElementById('user-table');
        if (!area) return;
        if (!isSilent && (!this._allUsers || this._allUsers.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.userTable ? Skeleton.userTable(5) : '';
        }

        try {
            const data = await API.user.list();
            const users = data || [];
            const newFingerprint = JSON.stringify(users.map(u => ({ id: u.id, username: u.username, role: u.role, aktif: u.aktif, kuota_dasar: u.kuota_main_bulanan, kuota_sisa: u.sisa_kuota_menit })));

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._allUsers = users;

            this.initSearch();
            this.render();
        } catch (err) {
            if (!isSilent) {
                area.innerHTML = '<div class="text-center text-red-400 py-10 text-xs sm:text-sm font-mono">Gagal memuat data kasir</div>';
                if (err.message && err.message.includes("Akses Ditolak")) {
                    area.innerHTML = '<div class="text-center text-red-400 py-10 text-xs sm:text-sm font-mono">Akses Ditolak. Anda bukan admin.</div>';
                }
            }
        }
    },

    getAdaptivePerPage() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w >= 1536 || h >= 950) return 8; // 2XL / Ultrawide
        if (w >= 1280 || h >= 800) return 7; // XL Desktop
        if (w >= 1024) return 6;             // Laptop
        if (w >= 768) return 5;              // Tablet
        return 4;                            // Mobile
    },

    initSearch() {
        if (!this._hasResizeListener) {
            this._hasResizeListener = true;
            window.addEventListener('resize', () => {
                if (typeof App !== 'undefined' && App.currentTab === 'user') {
                    const newPerPage = this.getAdaptivePerPage();
                    if (newPerPage !== this.perPage) {
                        this.perPage = newPerPage;
                        this.render();
                    }
                }
            });
        }
        this.perPage = this.getAdaptivePerPage();
    },

    debouncedSearch() {
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.doSearch(), 200);
    },

    doSearch() {
        const input = document.getElementById('user-search-input');
        const clearBtn = document.getElementById('user-search-clear');
        this.searchQuery = input ? input.value.trim().toLowerCase() : '';
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.currentPage = 1;
        this.render();
    },

    clearSearch() {
        const input = document.getElementById('user-search-input');
        const clearBtn = document.getElementById('user-search-clear');
        if (input) input.value = '';
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        this.render();
    },

    changePage(page) {
        this.currentPage = page;
        this.render();
    },
    });
})();
