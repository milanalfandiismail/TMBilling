(function () {
    window.__TM_BlackoutParts = window.__TM_BlackoutParts || {};
    Object.assign(window.__TM_BlackoutParts, {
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

    });
})();
