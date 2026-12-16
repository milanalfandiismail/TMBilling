// app/static/js/kasir/modules/struk/struk_state.js
// Submodul state & inisialisasi Struk; dimuat sebelum index.js

Object.assign(window.__TM_StrukParts = window.__TM_StrukParts || {}, {
    getAdaptivePerPage() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        if (height >= 1200) return 12;
        if (width >= 1536 || height >= 950) return 10; // 2xl / 1080p
        if (width >= 1280 || height >= 850) return 8;  // xl / 900p
        if (width >= 768)  return 6;                   // md, lg / 720p - 768p
        return 5;                                      // < md / mobile
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'struk') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.loadHistory(this.currentDate, 1);
            }
        }, 200));
    },

    resetState() {
        this.currentData = null;
        this.currentPage = 1;
        this.perPage = this.getAdaptivePerPage();
        this.currentDate = null;
        this.selectedId = null;
        this.searchQuery = '';
        this._lastFingerprint = null;
        if (this.searchDebounceTimer) {
            clearTimeout(this.searchDebounceTimer);
            this.searchDebounceTimer = null;
        }
        try {
            localStorage.removeItem('lastStrukData');
        } catch (e) {}
        const printBtn = document.getElementById('btn-print-struk');
        if (printBtn) printBtn.classList.add('hidden');
        const previewContent = document.getElementById('struk-preview');
        if (previewContent) {
            previewContent.innerHTML = `
                <div class="text-center py-6 text-neutral-500 space-y-1.5">
                    <div class="text-2xl opacity-30">🧾</div>
                    <p class="text-xs font-medium">Pilih transaksi di samping untuk melihat preview struk</p>
                </div>`;
        }
        const mobileModal = document.getElementById('modal-struk-mobile');
        if (mobileModal) mobileModal.classList.add('hidden');
        const mobilePreview = document.getElementById('struk-preview-mobile');
        if (mobilePreview) mobilePreview.innerHTML = '';
        const searchInput = document.getElementById('struk-search');
        if (searchInput) searchInput.value = '';
        const searchClearBtn = document.getElementById('struk-search-clear');
        if (searchClearBtn) searchClearBtn.classList.add('hidden');
        const historyContainer = document.getElementById('struk-history-list');
        if (historyContainer) historyContainer.innerHTML = '';
        const pagContainer = document.getElementById('struk-pagination');
        if (pagContainer) pagContainer.innerHTML = '';
        const dateSelect = document.getElementById('struk-date-picker');
        if (dateSelect) dateSelect.innerHTML = '<option value="">Semua Tanggal</option>';
    },

    async init() {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();
        await this.loadDateOptions();
        await this.loadHistory();

        const isRemote = typeof BranchManager !== 'undefined' && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0';
        if (isRemote) {
            try { localStorage.removeItem('lastStrukData'); } catch (e) {}
            this.currentData = null;
            this.selectedId = null;
            const printBtn = document.getElementById('btn-print-struk');
            if (printBtn) printBtn.classList.add('hidden');
            const previewContent = document.getElementById('struk-preview');
            if (previewContent) {
                previewContent.innerHTML = `
                    <div class="text-center py-6 text-neutral-500 space-y-1.5">
                        <div class="text-2xl opacity-30">🧾</div>
                        <p class="text-xs font-medium">Pilih transaksi di samping untuk melihat preview struk</p>
                    </div>`;
            }
        } else {
            const savedStruk = localStorage.getItem('lastStrukData');
            if (savedStruk) {
                try {
                    this.currentData = JSON.parse(savedStruk);
                    this.selectedId = this.currentData.no_nota || this.currentData.id;
                    this.renderPreview(this.currentData);
                    const printBtn = document.getElementById('btn-print-struk');
                    if (printBtn) printBtn.classList.remove('hidden');
                    this.updateActiveHistoryCard(this.selectedId);
                } catch (err) {
                    localStorage.removeItem('lastStrukData');
                }
            }
        }
    },

    switchSubTab(type) {
        this.currentSubTab = type;
        this.selectedId = null;
        this.perPage = this.getAdaptivePerPage();
        // Update active state
        ['billing', 'kantin'].forEach(t => {
            const el = document.getElementById(`struk-sub-${t}`);
            if (el) {
                if (t === type) {
                    el.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-md transition-all bg-neutral-100 text-black';
                } else {
                    el.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-md transition-all bg-transparent text-neutral-400 hover:text-neutral-200';
                }
            }
        });
        this.currentPage = 1;
        this.loadHistory();
    },

    async loadDateOptions() {
        const selectEl = document.getElementById('struk-date-picker');
        if (!selectEl) return;

        try {
            const res = await window.API.report.tanggalList();
            const dates = res.tanggal || [];

            if (dates.length === 0) {
                selectEl.innerHTML = '<option value="">Semua Tanggal</option>';
                return;
            }

            const options = ['<option value="">Semua Tanggal</option>'].concat(dates.map(date => {
                const [y, m, d] = date.split('-');
                return `<option value="${date}">${d}/${m}/${y}</option>`;
            })).join('');

            selectEl.innerHTML = options;

        } catch (err) {
            selectEl.innerHTML = '<option value="">Gagal memuat</option>';
        }
    }

});
