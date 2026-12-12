// app/static/js/kasir/modules/blackout/index.js

const Blackout = {
    currentDate: null,
    allData: [],
    filteredData: [],
    currentPage: 1,
    perPage: 6,
    totalPages: 1,
    currentStatusFilter: 'all',  // 'all' | 'pending' | 'resolved'
    currentTypeFilter: 'all',    // 'all' | 'member' | 'guest'
    currentGroupFilter: 'all',   // 'all' | specific group name (lowercase)
    searchQuery: '',
    _allGroups: [],
    _lastFingerprint: null,
    _hasResizeListener: false,

    getAdaptivePerPage() {
        const h = window.innerHeight;
        const w = window.innerWidth;
        if (h < 520) return 4;
        if (h < 640) return 5;
        if (w < 1280) return 6; // mobile, sm, md, lg: tepat 6 item
        if (w >= 1536 && h >= 1000) return 14;
        if (w >= 1280 && h >= 900) return 12;
        if (h >= 850) return 10;
        if (h >= 750) return 8;
        return 6;
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'blackout') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.applyFilters();
            }
        }, 200));
    },

    resetState() {
        this.currentDate = null;
        this.allData = [];
        this.filteredData = [];
        this.currentPage = 1;
        this.perPage = this.getAdaptivePerPage();
        this.currentStatusFilter = 'all';
        this.currentTypeFilter = 'all';
        this.currentGroupFilter = 'all';
        this.searchQuery = '';
        this._lastFingerprint = null;
    },

    async load() {
        this._initResizeListener();
        this.perPage = this.getAdaptivePerPage();
        await this.loadDates();
    },

    async loadDates() {
        try {
            const data = await API.blackout.dates();
            const dates = data.dates || [];
            this.renderDatePicker(dates);
            if (dates.length > 0) {
                this.currentDate = dates[0];
                await this.loadList(dates[0]);
            } else {
                this.allData = [];
                this.filteredData = [];
                this.renderEmpty();
            }
        } catch (err) {
            console.error("Blackout load error:", err);
            this.renderEmpty();
        }
    },

    renderDatePicker(dates) {
        const el = document.getElementById('blackout-date-picker');
        if (!el) return;
        el.innerHTML = dates.length === 0
            ? '<option value="">— Tidak Ada Data —</option>'
            : dates.map(d => `<option value="${d}">${d}</option>`).join('');
        el.onchange = () => this.loadList(el.value);
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'blackout') return;
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if (isAppModalOpen) return;
        return this.loadList(this.currentDate, true);
    },

    async loadList(date, isSilent = false) {
        this.currentDate = date;
        const tbody = document.getElementById('blackout-table-body');
        if (!tbody) return;

        if (!isSilent && (!this.allData || this.allData.length === 0)) {
            tbody.innerHTML = this.renderSkeletonRows(this.perPage || 5);
        }

        try {
            const data = await API.blackout.list(date);
            const list = data.data || [];

            const newFingerprint = JSON.stringify({
                date,
                items: list.map(b => ({
                    id: b.id,
                    pc: b.pc_kode,
                    jam: b.jam_mati,
                    tz: b.timezone,
                    sisa: b.sisa_waktu_mati,
                    resolved: b.is_blackout_resolved
                }))
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this.allData = list;

            await this.populateGroupFilter();
            this.applyFilters();
        } catch (err) {
            console.error("Gagal memuat daftar blackout:", err);
            if (!isSilent) {
                tbody.innerHTML = `<tr><td colspan="7" class="text-center text-red-400 py-6 text-xs font-medium">Gagal memuat data blackout: ${Utils.escapeHtml(err.message || 'Error')}</td></tr>`;
            }
        }
    },

    renderSkeletonRows(count = 6) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <tr>
                    <td class="w-[32%] sm:w-[22%] md:w-[17%] lg:w-[14%] xl:w-[14%] 2xl:w-[14%] px-2 sm:px-2.5 py-1.5 text-left">
                        <div class="h-3.5 bg-[#202020] rounded w-16"></div>
                    </td>
                    <td class="hidden sm:table-cell sm:w-[26%] md:w-[23%] lg:w-[16%] xl:w-[17%] 2xl:w-[18%] px-2 sm:px-2.5 py-1.5 text-left">
                        <div class="h-3.5 bg-[#262626] rounded w-20"></div>
                    </td>
                    <td class="hidden lg:table-cell lg:w-[9%] xl:w-[9%] 2xl:w-[9%] px-2 sm:px-2.5 py-1.5 text-center">
                        <div class="h-3.5 bg-[#202020] rounded w-12 mx-auto"></div>
                    </td>
                    <td class="hidden md:table-cell md:w-[18%] lg:w-[15%] xl:w-[15%] 2xl:w-[15%] px-2 sm:px-2.5 py-1.5 text-center">
                        <div class="h-3.5 bg-[#1e1e1e] rounded w-16 mx-auto"></div>
                    </td>
                    <td class="w-[28%] sm:w-[22%] md:w-[16%] lg:w-[13%] xl:w-[13%] 2xl:w-[13%] px-2 sm:px-2.5 py-1.5 text-center">
                        <div class="h-3.5 bg-[#202020] rounded w-16 mx-auto"></div>
                    </td>
                    <td class="hidden lg:table-cell lg:w-[9%] xl:w-[9%] 2xl:w-[9%] px-2 sm:px-2.5 py-1.5 text-center">
                        <div class="h-3.5 bg-[#202020] rounded-full w-14 mx-auto"></div>
                    </td>
                    <td class="w-[40%] sm:w-[30%] md:w-[26%] lg:w-[24%] xl:w-[23%] 2xl:w-[22%] px-2 sm:px-2.5 py-1.5 text-right">
                        <div class="h-5 bg-[#202020] rounded w-20 ml-auto"></div>
                    </td>
                </tr>`;
        }
        return html;
    },

    async populateGroupFilter() {
        const select = document.getElementById('blackout-group-select');
        let groups = [];
        try {
            const res = await API.grup.list();
            groups = res.grup || [];
        } catch (err) {
            const unique = [...new Set(this.allData.map(s => s.grup).filter(Boolean))];
            groups = unique.map(name => ({ id: name, nama: name, warna: '#3B82F6' }));
        }
        this._allGroups = groups;

        if (select) {
            const prevVal = this.currentGroupFilter;
            let optionsHtml = '<option value="all">Semua Grup</option>';
            groups.forEach(g => {
                const gName = (g.nama || '').toLowerCase();
                optionsHtml += `<option value="${Utils.escapeHtml(gName)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`;
            });
            select.innerHTML = optionsHtml;
            select.value = prevVal || 'all';
        }
    },

    renderStatusTabs() {
        const pendingCount = this.allData.filter(s => !s.is_blackout_resolved).length;
        const resolvedCount = this.allData.filter(s => s.is_blackout_resolved).length;
        const allCount = this.allData.length;

        const container = document.getElementById('blackout-status-tabs');
        if (!container) return;

        const st = this.currentStatusFilter;
        // xss-reviewed: hanya angka dan kelas CSS dari state internal
        container.innerHTML = `
            <button type="button"  data-on-click="Blackout.setStatusFilter" data-on-click-args='${JSON.stringify(["all"]).split("'").join("&#39;")}' data-status="all"
                class="blackout-status-pill px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${st === 'all' ? 'bg-[#161616] text-white border border-neutral-400 shadow-sm' : 'bg-[#0a0a0a] text-neutral-400 border border-[#1f1f1f] hover:border-[#333] hover:text-neutral-200'}">
                <span>Semua</span>
                <span class="text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full ${st === 'all' ? 'bg-neutral-800 text-neutral-200' : 'bg-[#161616] text-neutral-500'} font-mono">${allCount}</span>
            </button>
            <button type="button"  data-on-click="Blackout.setStatusFilter" data-on-click-args='${JSON.stringify(["pending"]).split("'").join("&#39;")}' data-status="pending"
                class="blackout-status-pill px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${st === 'pending' ? 'bg-[#161616] text-white border border-red-500/60 shadow-sm' : 'bg-[#0a0a0a] text-neutral-400 border border-[#1f1f1f] hover:border-[#333] hover:text-neutral-200'}">
                <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                <span>Menunggu</span>
                <span class="text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full ${st === 'pending' ? 'bg-red-950 text-red-300' : 'bg-[#161616] text-neutral-500'} font-mono">${pendingCount}</span>
            </button>
            <button type="button"  data-on-click="Blackout.setStatusFilter" data-on-click-args='${JSON.stringify(["resolved"]).split("'").join("&#39;")}' data-status="resolved"
                class="blackout-status-pill px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${st === 'resolved' ? 'bg-[#161616] text-white border border-emerald-500/60 shadow-sm' : 'bg-[#0a0a0a] text-neutral-400 border border-[#1f1f1f] hover:border-[#333] hover:text-neutral-200'}">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Selesai</span>
                <span class="text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full ${st === 'resolved' ? 'bg-emerald-950 text-emerald-300' : 'bg-[#161616] text-neutral-500'} font-mono">${resolvedCount}</span>
            </button>
        `;
    },

    setStatusFilter(status) {
        this.currentStatusFilter = status || 'all';
        this.currentPage = 1;
        this.applyFilters();
    },

    setTypeFilter(type) {
        this.currentTypeFilter = type || 'all';
        const select = document.getElementById('blackout-type-select');
        if (select) select.value = this.currentTypeFilter;
        this.currentPage = 1;
        this.applyFilters();
    },

    selectGroup(groupName) {
        this.currentGroupFilter = (groupName || '').toLowerCase() || 'all';
        const select = document.getElementById('blackout-group-select');
        if (select) select.value = this.currentGroupFilter;
        this.currentPage = 1;
        this.applyFilters();
    },

    doSearch() {
        const input = document.getElementById('blackout-search-input');
        this.searchQuery = input ? input.value.trim().toLowerCase() : '';
        const clearBtn = document.getElementById('blackout-search-clear');
        if (clearBtn) clearBtn.classList.toggle('hidden', !this.searchQuery);
        this.currentPage = 1;
        this.applyFilters();
    },

    debouncedSearch: Utils.debounce(function() {
        Blackout.doSearch();
    }, 300),

    clearSearch() {
        const input = document.getElementById('blackout-search-input');
        if (input) input.value = '';
        const clearBtn = document.getElementById('blackout-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        this.applyFilters();
    },

    resetFilters() {
        this.currentStatusFilter = 'all';
        this.currentTypeFilter = 'all';
        this.currentGroupFilter = 'all';
        this.searchQuery = '';
        this.currentPage = 1;

        const input = document.getElementById('blackout-search-input');
        if (input) input.value = '';
        const clearBtn = document.getElementById('blackout-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');

        const typeSelect = document.getElementById('blackout-type-select');
        if (typeSelect) typeSelect.value = 'all';

        const groupSelect = document.getElementById('blackout-group-select');
        if (groupSelect) groupSelect.value = 'all';

        this.applyFilters();
    },

    applyFilters() {
        const q = this.searchQuery;
        const status = this.currentStatusFilter;
        const type = this.currentTypeFilter;
        const group = this.currentGroupFilter;

        let filtered = this.allData.filter(s => {
            // Status match
            if (status === 'pending' && s.is_blackout_resolved) return false;
            if (status === 'resolved' && !s.is_blackout_resolved) return false;

            // Type match
            if (type !== 'all' && s.tipe !== type) return false;

            // Group match
            if (group !== 'all' && (s.grup || '').toLowerCase() !== group) return false;

            // Search query match (PC kode or Username)
            if (q) {
                const pcMatch = (s.pc_kode || '').toLowerCase().includes(q);
                const userMatch = (s.username || '').toLowerCase().includes(q);
                if (!pcMatch && !userMatch) return false;
            }

            return true;
        });

        // Sort: pending first, then tipe (member dulu baru guest), then grup, then id descending
        filtered.sort((a, b) => {
            if (a.is_blackout_resolved !== b.is_blackout_resolved) {
                return a.is_blackout_resolved ? 1 : -1;
            }
            if (a.tipe !== b.tipe) {
                return a.tipe === 'member' ? -1 : 1;
            }
            const grupDiff = (a.grup || '').localeCompare(b.grup || '');
            if (grupDiff !== 0) {
                return grupDiff;
            }
            return b.id - a.id;
        });

        this.filteredData = filtered;

        // Render counters on status pills
        this.renderStatusTabs();

        // Update Clear Resolved button visibility
        const clearBtn = document.getElementById('blackout-btn-clear-resolved');
        if (clearBtn) {
            const hasResolved = this.allData.some(s => s.is_blackout_resolved);
            clearBtn.classList.toggle('hidden', !hasResolved);
        }

        this.totalPages = Math.ceil(this.filteredData.length / this.perPage) || 1;
        if (this.currentPage > this.totalPages) {
            this.currentPage = this.totalPages;
        }
        if (this.currentPage < 1) {
            this.currentPage = 1;
        }

        const startIdx = (this.currentPage - 1) * this.perPage;
        const pageItems = this.filteredData.slice(startIdx, startIdx + this.perPage);

        this.renderTable(pageItems);
        this.renderPagination();
    },

    gotoPage(page) {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        const startIdx = (this.currentPage - 1) * this.perPage;
        const pageItems = this.filteredData.slice(startIdx, startIdx + this.perPage);
        this.renderTable(pageItems);
        this.renderPagination();
    },

    renderPagination() {
        const container = document.getElementById('blackout-pagination-controls');
        if (!container) return;

        const totalRecords = this.filteredData.length;
        if (totalRecords === 0) {
            container.innerHTML = '';
            return;
        }

        const startItem = (this.currentPage - 1) * this.perPage + 1;
        const endItem = Math.min(this.currentPage * this.perPage, totalRecords);
        const hasPrev = this.currentPage > 1;
        const hasNext = this.currentPage < this.totalPages;

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        container.innerHTML = `
            <div class="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-mono">
                <div class="text-neutral-400 truncate">
                    <span class="sm:hidden font-mono text-[10px]">${startItem}-${endItem}/${totalRecords}</span>
                    <span class="hidden sm:inline">Menampilkan <strong class="text-neutral-200">${startItem}-${endItem}</strong> dari <strong class="text-neutral-200">${totalRecords}</strong> Sesi</span>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button  data-on-click="Blackout.gotoPage" data-on-click-args='${JSON.stringify([this.currentPage - 1]).split("'").join("&#39;")}'
                        class="px-2 sm:px-2.5 py-0.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 font-bold rounded transition-colors ${!hasPrev ? 'opacity-30 cursor-not-allowed' : ''}" ${!hasPrev ? 'disabled' : ''}
                        title="Halaman Sebelumnya">
                        <span class="sm:hidden font-bold">&lsaquo;</span>
                        <span class="hidden sm:inline">&larr; Prev</span>
                    </button>
                    <span class="px-1.5 sm:px-2 py-0.5 bg-[#0c0c0c] border border-[#1c1c1c] rounded text-neutral-200 font-mono font-bold text-[10px] sm:text-xs">
                        ${this.currentPage}/${this.totalPages}
                    </span>
                    <button  data-on-click="Blackout.gotoPage" data-on-click-args='${JSON.stringify([this.currentPage + 1]).split("'").join("&#39;")}'
                        class="px-2 sm:px-2.5 py-0.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 font-bold rounded transition-colors ${!hasNext ? 'opacity-30 cursor-not-allowed' : ''}" ${!hasNext ? 'disabled' : ''}
                        title="Halaman Berikutnya">
                        <span class="sm:hidden font-bold">&rsaquo;</span>
                        <span class="hidden sm:inline">Next &rarr;</span>
                    </button>
                </div>
            </div>
        `;
    },

};

window.Blackout = Blackout;
