// app/static/js/kasir/modules/paket/paket_view.js
// Submodul view/filter/navigasi Paket; dimuat sebelum index.js
(function () {
    window.__TM_PaketParts = window.__TM_PaketParts || {};
    Object.assign(window.__TM_PaketParts, {
    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('paket-table').classList.toggle('hidden', arsip);
        document.getElementById('paket-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('paket-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('paket-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.setGrup(arsip ? (this.currentGrupId || null) : null);
        if (arsip) {
            this._loadArsipGroups();
            ArsipList.onChanged(() => { this._loadArsipGroups(); this.load(true); });
            ArsipList.mount({
                res: 'paket',
                container: document.getElementById('paket-arsip-list')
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
        if (width >= 1024) return 8; // lg, xl, 2xl
        if (width >= 768)  return 7;  // md
        return 5;                     // < md
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'paket') return;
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
        const searchInput = document.getElementById('paket-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('paket-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'paket') return;
        const modalPaket = document.getElementById('modal-tambah-paket');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalPaket && !modalPaket.classList.contains('hidden')) || isAppModalOpen) {
            return;
        }
        return this.load(true);
    },

    doSearch() {
        const input = document.getElementById('paket-search-input');
        this.searchQuery = input ? input.value.trim() : '';
        const clearBtn = document.getElementById('paket-search-clear');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.currentPage = 1;
        this.load();
    },

    debouncedSearch: Utils.debounce(function() {
        Paket.doSearch();
    }, 400),

    clearSearch() {
        const input = document.getElementById('paket-search-input');
        if (input) input.value = '';
        const clearBtn = document.getElementById('paket-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        this.load();
    },

    changePage(page) {
        if (page < 1) return;
        this.currentPage = page;
        this.renderActiveGroup();
    },
    });
})();
