(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('pc-table').classList.toggle('hidden', arsip);
        document.getElementById('pc-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('pc-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('pc-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.setGrup(arsip ? (this.currentGrupId || null) : null);
        if (arsip) {
            this._loadArsipGroups();
            ArsipList.onChanged(() => { this._loadArsipGroups(); this.load(true); });
            ArsipList.mount({
                res: 'pc',
                container: document.getElementById('pc-arsip-list')
            });
        } else {
            ArsipList.onChanged(null);
            this.currentGrupId = '';
            this.renderTabs();
            this.load(true);
        }
    },

    getAdaptivePerPage() {
        const width = window.innerWidth;
        if (width >= 1536) return 24; // 2xl (6 x 4)
        if (width >= 1280) return 18; // xl (6 x 3)
        if (width >= 768)  return 12; // md, lg (4 x 3)
        return 8;                     // < md (2 x 4)
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'pc') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.renderActiveGroup();
            }
        }, 200));
    },

    resetFilters() {
        this.currentPage = 1;
        this.searchQuery = '';
        const searchInput = document.getElementById('pc-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'pc') return;
        const modalPC = document.getElementById('modal-tambah-pc');
        const modalBatch = document.getElementById('modal-batch-pc');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalPC && !modalPC.classList.contains('hidden')) ||
            (modalBatch && !modalBatch.classList.contains('hidden')) ||
            isAppModalOpen) {
            return;
        }
        return this.load(true);
    },
    });
})();
