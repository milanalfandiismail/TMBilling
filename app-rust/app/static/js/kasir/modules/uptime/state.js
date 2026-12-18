(function () {
    window.__TM_UptimeParts = window.__TM_UptimeParts || {};
    const state = {
    mode: 'daily', // 'daily' atau 'range'
    currentPreset: 'today',
    currentDate: null,
    _lastFingerprint: null,
    _lastData: null,
    
    // Pagination & Group Filter state
    currentPage: 1,
    perPage: 10,
    activeGroup: 'Semua',
    _rawData: [],
    _reportMeta: {},
    _hasResizeListener: false,

    getAdaptivePerPage() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w >= 1536 && h >= 950) return 8;  // 2xl / 1080p full screen
        if (w >= 1024 && h >= 850) return 6;  // lg desktop
        if (w >= 768)  return 6;               // md tablet
        return 5;                              // mobile (< md)
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', () => {
            if (typeof App !== 'undefined' && App.currentTab !== 'uptime') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.renderTableContent();
            }
        });
    },

    init() {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();
        this.setPreset('today');
    },

    setPreset(preset) {
        this.currentPreset = preset;
        const now = new Date();
        const formatDate = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const customContainer = document.getElementById('uptime-custom-container');
        const dateInput = document.getElementById('uptime-date');
        const startInput = document.getElementById('uptime-start');
        const endInput = document.getElementById('uptime-end');
        const thSeenFirst = document.getElementById('th-seen-first');
        const thSeenLast = document.getElementById('th-seen-last');

        // Reset pill styles
        document.querySelectorAll('.uptime-preset-btn').forEach(btn => {
            btn.className = "uptime-preset-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold transition-all whitespace-nowrap bg-[#161616] hover:bg-[#222] text-neutral-300 hover:text-white border border-[#262626]";
        });
        const activeBtn = document.getElementById(`uptime-preset-${preset}`);
        if (activeBtn) {
            activeBtn.className = "uptime-preset-btn px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold transition-all whitespace-nowrap bg-neutral-100 text-black shadow-sm";
        }

        this.currentPage = 1;
        this.activeGroup = 'Semua';

        if (preset === 'today') {
            if (customContainer) customContainer.classList.add('hidden');
            this.mode = 'daily';
            if (dateInput) dateInput.value = formatDate(now);
            if (thSeenFirst) thSeenFirst.textContent = 'Waktu / Rentang Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
            this.load();
        } else if (preset === 'yesterday') {
            if (customContainer) customContainer.classList.add('hidden');
            this.mode = 'daily';
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (dateInput) dateInput.value = formatDate(yesterday);
            if (thSeenFirst) thSeenFirst.textContent = 'Waktu / Rentang Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
            this.load();
        } else if (preset === '7days') {
            if (customContainer) customContainer.classList.add('hidden');
            this.mode = 'range';
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            if (startInput) startInput.value = formatDate(sevenDaysAgo);
            if (endInput) endInput.value = formatDate(now);
            if (thSeenFirst) thSeenFirst.textContent = 'Hari Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
            this.load();
        } else if (preset === '30days') {
            if (customContainer) customContainer.classList.add('hidden');
            this.mode = 'range';
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            if (startInput) startInput.value = formatDate(thirtyDaysAgo);
            if (endInput) endInput.value = formatDate(now);
            if (thSeenFirst) thSeenFirst.textContent = 'Hari Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
            this.load();
        } else if (preset === 'custom') {
            if (customContainer) {
                const isHidden = customContainer.classList.toggle('hidden');
                if (!isHidden) {
                    const cStart = document.getElementById('uptime-custom-start');
                    const cEnd = document.getElementById('uptime-custom-end');
                    if (cStart && !cStart.value) cStart.value = startInput?.value || formatDate(now);
                    if (cEnd && !cEnd.value) cEnd.value = endInput?.value || formatDate(now);
                }
            }
        }
    },

    applyCustom() {
        const cStart = document.getElementById('uptime-custom-start')?.value;
        const cEnd = document.getElementById('uptime-custom-end')?.value;
        if (!cStart || !cEnd) {
            if (typeof Toast !== 'undefined') Toast.error('Tanggal mulai dan akhir wajib diisi');
            return;
        }

        const dateInput = document.getElementById('uptime-date');
        const startInput = document.getElementById('uptime-start');
        const endInput = document.getElementById('uptime-end');
        const thSeenFirst = document.getElementById('th-seen-first');
        const thSeenLast = document.getElementById('th-seen-last');

        this.currentPage = 1;
        this.activeGroup = 'Semua';

        if (cStart === cEnd) {
            this.mode = 'daily';
            if (dateInput) dateInput.value = cStart;
            if (thSeenFirst) thSeenFirst.textContent = 'Waktu / Rentang Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
        } else {
            this.mode = 'range';
            if (startInput) startInput.value = cStart;
            if (endInput) endInput.value = cEnd;
            if (thSeenFirst) thSeenFirst.textContent = 'Hari Aktif';
            if (thSeenLast) thSeenLast.textContent = 'Durasi Online & Billing';
        }
        this.load();
    },

    toggleMode() {
        this.load();
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'uptime') return;
        return this.load(true);
    },
    };
    window.__TM_UptimeParts.state = state;
})();
