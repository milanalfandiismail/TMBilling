(function () {
    window.__TM_BlackoutParts = window.__TM_BlackoutParts || {};
    Object.assign(window.__TM_BlackoutParts, {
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

    });
})();
