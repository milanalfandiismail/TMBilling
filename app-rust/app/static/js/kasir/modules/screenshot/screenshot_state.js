// app/static/js/kasir/modules/screenshot/screenshot_state.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    resetState() {
        this.cachedData = [];
        this.groups = [];
        this.currentGrupId = null;
        this.searchQuery = '';
        this.filterStatus = 'all';
        this._isFetching = false;
        this._lastFingerprint = null;
        this._lastFetchTs = 0;
        const searchInput = document.getElementById('screenshot-search');
        if (searchInput) searchInput.value = '';
        const searchClear = document.getElementById('screenshot-search-clear');
        if (searchClear) searchClear.classList.add('hidden');
        const filterSelect = document.getElementById('screenshot-filter');
        if (filterSelect) filterSelect.value = 'all';
    },

    init() {
        if (typeof App !== 'undefined' && App.currentTab === 'screenshot') {
            this.bindEvents();
            this.load();
        }
    },

    bindEvents() {
        const searchInput = document.getElementById('screenshot-search');
        const searchClear = document.getElementById('screenshot-search-clear');
        const filterSelect = document.getElementById('screenshot-filter');

        if (searchInput && !searchInput._boundLive) {
            searchInput._boundLive = true;
            searchInput.addEventListener('input', (e) => {
                const val = (e.target.value || '').trim();
                if (searchClear) searchClear.classList.toggle('hidden', !val);
                if (this.searchTimeout) clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.searchQuery = val.toLowerCase();
                    this.renderGrid();
                }, 250);
            });
        }

        if (filterSelect && !filterSelect._boundLive) {
            filterSelect._boundLive = true;
            filterSelect.addEventListener('change', (e) => {
                this.filterStatus = e.target.value;
                this.renderGrid();
            });
        }
    },

    clearSearch() {
        const searchInput = document.getElementById('screenshot-search');
        if (searchInput) searchInput.value = '';
        const searchClear = document.getElementById('screenshot-search-clear');
        if (searchClear) searchClear.classList.add('hidden');
        this.searchQuery = '';
        this.renderGrid();
    },

    // Backward compatibility jika ada yang memanggil
    startPolling() { },
    stopPolling() { },
    });
})();
