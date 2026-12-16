// app/static/js/kasir/modules/game/game_core.js

(function () {
    window.__TM_GameParts = window.__TM_GameParts || {};
    Object.assign(window.__TM_GameParts, {
    getAdaptivePerPage() {
        if (window.innerWidth >= 1536) return 8;
        if (window.innerWidth >= 768) return 7;
        return 6;
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        this._wasMobile = window.innerWidth < 768;
        const handleResize = () => {
            if (typeof App !== 'undefined' && !['game', 'game_management'].includes(App.currentTab)) return;
            const newPerPage = this.getAdaptivePerPage();
            const isMobileNow = window.innerWidth < 768;
            if (newPerPage !== this.perPage || isMobileNow !== this._wasMobile) {
                this._wasMobile = isMobileNow;
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.renderGames();
            }
        };
        window.addEventListener('resize', (typeof Utils !== 'undefined' && Utils.debounce) ? Utils.debounce(handleResize, 200) : handleResize);
    },

    async init() {
        this.setupCropperEvents();
        await this.fetchCategories();
        await this.fetchGames();
    },

    async fetchCategories() {
        try {
            const res = await API.request('/api/v1/kasir/game/kategori');
            if (res.success) {
                this.categories = res.data || [];
                this.renderCategoryFilters();
                this.renderCategoryQuickPills();
            }
        } catch (e) {
            console.error('Error fetching categories:', e);
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && !['game', 'game_management'].includes(App.currentTab)) return;
        const modalForm = document.getElementById('game-modal');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalForm && !modalForm.classList.contains('hidden')) || isAppModalOpen) {
            return;
        }
        return this.fetchGames(true);
    },

    async fetchGames(isSilent = false) {
        this._initResizeListener();
        this.perPage = this.getAdaptivePerPage();

        const tbody = document.getElementById('game-table-body');
        if (tbody && !isSilent && (!this.games || this.games.length === 0) && typeof Skeleton !== 'undefined') {
            tbody.innerHTML = Skeleton.gameRows ? Skeleton.gameRows(this.perPage) : (Skeleton.tableRows ? Skeleton.tableRows(this.perPage, 5) : '');
        }

        try {
            const url = `/api/v1/kasir/game/?category=${this.currentCategory}&tipe=${this.currentType}&q=${encodeURIComponent(this.searchQuery)}`;
            const res = await API.request(url);
            if (res.success) {
                const games = res.data || [];
                const newFingerprint = JSON.stringify({
                    cat: this.currentCategory,
                    type: this.currentType,
                    q: this.searchQuery,
                    games: games.map(g => ({ id: g.id, nama: g.nama, play_count: g.play_count, is_active: g.is_active }))
                });

                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }
                this._lastFingerprint = newFingerprint;

                this.games = games;
                this.renderGames();
            }
        } catch (e) {
            if (!isSilent) {
                console.error('Error fetching games/apps:', e);
            }
        }
    },
    });
})();
