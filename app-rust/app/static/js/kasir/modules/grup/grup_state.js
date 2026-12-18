(function () {
    window.__TM_GrupParts = window.__TM_GrupParts || {};
    Object.assign(window.__TM_GrupParts, {
    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('grup-table').classList.toggle('hidden', arsip);
        document.getElementById('grup-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('grup-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('grup-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        if (arsip) {
            ArsipList.mount({
                res: 'grup',
                container: document.getElementById('grup-arsip-list')
            });
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'grup') return;
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if (isAppModalOpen) return;
        return this.load(true);
    },

    async load(isSilent = false) {
        const area = document.getElementById('grup-table');
        if (area && !isSilent && (!this._allGrupList || this._allGrupList.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.grupTable ? Skeleton.grupTable(5) : (Skeleton.tableRows ? Skeleton.tableRows(5, 4) : '');
        }
        try {
            const data = await API.grup.list();
            const list = (data.grup || data.grup_list || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            
            const newFingerprint = JSON.stringify(list.map(g => ({ id: g.id, nama: g.nama, warna: g.warna, count: g.pc_count })));
            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._allGrupList = list;

            this.updateAllDropdowns(list);
            this.initSearch();
            if (area) this.render();
        } catch (err) {
            if (!isSilent) {
                console.error("Grup Load Error:", err);
            }
        }
    },

    getAdaptivePerPage() {
        const width = window.innerWidth;
        if (width >= 1536) return 10; // 2xl
        if (width >= 1280) return 8;  // xl
        if (width >= 768)  return 7;  // md, lg
        return 5;                     // < md
    },

    initSearch() {
        if (!this._hasResizeListener) {
            this._hasResizeListener = true;
            window.addEventListener('resize', () => {
                if (typeof App !== 'undefined' && App.currentTab === 'grup') {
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
        const input = document.getElementById('grup-search-input');
        const clearBtn = document.getElementById('grup-search-clear');
        this.searchQuery = input ? input.value.trim().toLowerCase() : '';
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.currentPage = 1;
        this.render();
    },

    clearSearch() {
        const input = document.getElementById('grup-search-input');
        const clearBtn = document.getElementById('grup-search-clear');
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
