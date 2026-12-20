(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    mountArsip(items) {
        if (!this.arsipMode) return;
        return ArsipList.mount({ res: 'pc', container: document.getElementById('pc-arsip-list'), items });
    },

    selectGroup(grupId) {
        this.currentGrupId = (grupId === '' || grupId === null || grupId === undefined) ? '' : Number(grupId);
        this.currentPage = 1;
        this.renderTabs();
        if (this.arsipMode) {
            ArsipList.setGrup(this.currentGrupId || null);
            return this.mountArsip();
        }
        this.renderActiveGroup();
    },

    renderActiveGroup() {
        const activeGroup = (this.groups || []).find(g => Number(g.id) === Number(this.currentGrupId)) || null;
        const filteredPcs = this.currentGrupId
            ? (this._allPcs || []).filter(p => Number(p.grup_id) === Number(this.currentGrupId))
            : (this._allPcs || []);

        PCGrid.render(filteredPcs, {
            activeGroup: activeGroup,
            currentPage: this.currentPage,
            perPage: this.perPage
        });
    },

    doSearch() {
        const input = document.getElementById('pc-search-input');
        this.searchQuery = input ? input.value.trim() : '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.currentPage = 1;
        if (this.arsipMode) ArsipList.setGrup(this.currentGrupId || null);
        this.load();
    },

    debouncedSearch: Utils.debounce(function() {
        PC.doSearch();
    }, 400),

    clearSearch() {
        const input = document.getElementById('pc-search-input');
        if (input) input.value = '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        if (this.arsipMode) ArsipList.setGrup(this.currentGrupId || null);
        this.load();
    },

    changePage(page) {
        if (page < 1) return;
        this.currentPage = page;
        this.renderActiveGroup();
    },
    });
})();
