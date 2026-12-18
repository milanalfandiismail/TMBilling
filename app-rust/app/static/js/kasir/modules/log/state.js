(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.log = ns.log || {};
    Object.assign(ns.log, {
    currentCategory: 'Semua',
    rawLogs: [],
    filteredLogs: [],
    currentPage: 1,
    perPage: 8,
    _lastFingerprint: null,
    _hasResizeListener: false,

    getAdaptivePerPage() {
        const isMobile = window.innerWidth < 768;
        // Overhead komponen non-tabel (navbar ~56px, padding page ~16-48px, toolbar ~75-130px, card table header/pagination ~90px)
        const overhead = isMobile ? 260 : (window.innerWidth >= 1536 ? 240 : 220);
        const rowHeight = isMobile ? 48 : (window.innerWidth >= 1536 ? 38 : 34);
        const availableHeight = Math.max(120, window.innerHeight - overhead);
        const calculated = Math.floor(availableHeight / rowHeight);
        
        // Klem aman agar proporsional tanpa dead space dan tanpa scrollbar
        const minRows = isMobile ? 5 : 6;
        const maxRows = isMobile ? 6 : (window.innerWidth >= 1536 ? 14 : 10);
        return Math.max(minRows, Math.min(calculated, maxRows));
    },

    _wasMobile: null,

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        this._wasMobile = window.innerWidth < 768;
        const handleResize = () => {
            if (typeof App !== 'undefined' && App.currentTab !== 'log') return;
            const newPerPage = this.getAdaptivePerPage();
            const isMobileNow = window.innerWidth < 768;
            if (newPerPage !== this.perPage || isMobileNow !== this._wasMobile) {
                this._wasMobile = isMobileNow;
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.render();
            }
        };
        window.addEventListener('resize', (typeof Utils !== 'undefined' && Utils.debounce) ? Utils.debounce(handleResize, 200) : handleResize);
    },

    // Pemetaan 5 kategori esensial ke canonical categories di backend
    CATEGORY_MAP: {
        'Semua': [],
        'auth': ['AUTHENTICATION', 'USER_ACCOUNT', 'AUTHORIZATION_SECURITY'],
        'billing': ['PAYMENT_BILLING', 'TRANSACTION', 'SESI_BILLING', 'DATA_CATALOG', 'transaksi', 'sesi'],
        'system': ['CONFIGURATION', 'API_INTEGRATION', 'BACKGROUND_JOB', 'MAINTENANCE', 'MONITOR_REMOTE', 'TOURNAMENT_GAME', 'SYSTEM', 'sistem'],
        'error': ['ERROR_FAILURE', 'blackout']
    },

    updatePillStyles() {
        const pills = ['Semua', 'auth', 'billing', 'system', 'error'];
        pills.forEach(p => {
            const el = document.getElementById(`log-cat-${p}`);
            if (el) {
                if (p === this.currentCategory) {
                    el.className = 'px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-xs 2xl:text-sm font-bold transition-all whitespace-nowrap bg-neutral-100 text-black shadow-sm shrink-0';
                } else {
                    el.className = 'px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-xs 2xl:text-sm font-bold transition-all whitespace-nowrap bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c] shrink-0';
                }
            }
        });
    },

    async load(filter = '', isSilent = false) {
        this._initResizeListener();
        this.perPage = this.getAdaptivePerPage();

        const container = document.getElementById('log-rows');
        if (container && !isSilent && (!this.rawLogs || this.rawLogs.length === 0) && typeof Skeleton !== 'undefined') {
            container.innerHTML = Skeleton.logRows ? Skeleton.logRows(this.perPage) : (Skeleton.tableRows ? Skeleton.tableRows(this.perPage, 8) : '');
        }

        try {
            this.updatePillStyles();
            const data = await API.report.logs(filter, 500, '');
            const logs = data.logs || [];

            const newFingerprint = JSON.stringify({ filter, count: logs.length, top: logs[0]?.timestamp });
            if (isSilent && this._lastFingerprint === newFingerprint) {
                return;
            }
            this._lastFingerprint = newFingerprint;
            this.rawLogs = logs;

            this.applyFilter();
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat log sistem');
            }
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'log') return;
        const filterInput = document.getElementById('filter-log');
        const filterStr = filterInput ? filterInput.value.trim() : '';
        return this.load(filterStr, true);
    },

    switchCategory(category) {
        this.currentCategory = category;
        this.updatePillStyles();
        this.applyFilter();
    },

    filter() {
        const filterInput = document.getElementById('filter-log');
        const clearBtn = document.getElementById('btn-clear-log-search');
        if (filterInput && clearBtn) {
            clearBtn.classList.toggle('hidden', !filterInput.value.trim());
        }
        this.applyFilter();
    },

    applyFilter() {
        const filterInput = document.getElementById('filter-log');
        const query = filterInput ? filterInput.value.trim().toLowerCase() : '';

        const targetCats = this.CATEGORY_MAP[this.currentCategory] || [];

        this.filteredLogs = (this.rawLogs || []).filter(log => {
            // 1. Filter kategori
            if (this.currentCategory !== 'Semua' && targetCats.length > 0) {
                const logCat = (log.category || '').toUpperCase();
                const act = (log.action || '').toUpperCase();
                const matchesCat = targetCats.some(c => logCat.includes(c.toUpperCase()) || act.includes(c.toUpperCase()));
                if (!matchesCat) return false;
            }

            // 2. Filter search query
            if (query) {
                const fullText = `${log.timestamp || ''} ${log.user || ''} ${log.action || ''} ${log.detail || ''} ${log.ip_address || ''} ${log.category || ''}`.toLowerCase();
                if (!fullText.includes(query)) return false;
            }

            return true;
        });

        this.currentPage = 1;
        this.render();
    },
    });
})();
