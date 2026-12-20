// app/static/js/kasir/modules/game/game_filters.js

(function () {
    window.__TM_GameParts = window.__TM_GameParts || {};
    Object.assign(window.__TM_GameParts, {
    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('game-table-wrap').classList.toggle('hidden', arsip);
        document.getElementById('game-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('game-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('game-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.filter.tipe = arsip ? this.currentType : null;
        ArsipList.filter.kategori = arsip ? this.currentCategory : null;
        if (arsip) {
            ArsipList.onChanged(() => {
                this._lastFingerprint = null;
                this.fetchGames(true);
                ArsipList.mount({ res: 'game', container: document.getElementById('game-arsip-list') });
            });
            ArsipList.mount({
                res: 'game',
                container: document.getElementById('game-arsip-list')
            });
        } else {
            ArsipList.onChanged(null);
            this._lastFingerprint = null;
            this.fetchGames(true);
        }
    },

    renderCategoryFilters() {
        const filterSelect = document.getElementById('game-category-filter');
        if (!filterSelect) return;
        let html = '<option value="all">Semua Kategori</option>';
        this.categories.forEach(c => {
            html += `<option value="${Utils.escapeHtml(c.nama)}">${Utils.escapeHtml(c.nama)}</option>`;
        });
        filterSelect.innerHTML = html;
        filterSelect.value = this.currentCategory;
    },

    filterType(type) {
        this.currentType = type;
        this.currentPage = 1;
        if (this.arsipMode) {
            ArsipList.filter.tipe = type;
            ArsipList.mount({ res: 'game', container: document.getElementById('game-arsip-list') });
            return;
        }
        this.fetchGames();
    },

    filterCategory(cat) {
        this.currentCategory = cat;
        this.currentPage = 1;
        if (this.arsipMode) {
            ArsipList.filter.kategori = cat;
            ArsipList.mount({ res: 'game', container: document.getElementById('game-arsip-list') });
            return;
        }
        this.fetchGames();
    },

    handleSearch(query) {
        this.searchQuery = query;
        const clearBtn = document.getElementById('btn-clear-game-search');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !query.trim());
        }
        this.currentPage = 1;
        this.fetchGames();
    },

    resetFilters() {
        const searchInput = document.getElementById('game-search');
        if (searchInput) searchInput.value = '';
        const typeFilter = document.getElementById('game-type-filter');
        if (typeFilter) typeFilter.value = 'all';
        const catFilter = document.getElementById('game-category-filter');
        if (catFilter) catFilter.value = 'all';
        const clearBtn = document.getElementById('btn-clear-game-search');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentType = 'all';
        this.currentCategory = 'all';
        this.currentPage = 1;
        if (this.arsipMode) {
            ArsipList.filter.tipe = 'all';
            ArsipList.filter.kategori = 'all';
            ArsipList.mount({ res: 'game', container: document.getElementById('game-arsip-list') });
            return;
        }
        this.fetchGames();
    },
    });
})();
