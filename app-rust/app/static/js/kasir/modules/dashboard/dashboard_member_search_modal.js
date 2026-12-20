// app/static/js/kasir/modules/dashboard/dashboard_member_search_modal.js

/**
 * Dashboard - Member Search Modal & Filter Sub-module
 * Menangani modal pencarian cepat member, filter grup, dan pencarian member.
 */
(function () {
    window.__TM_DashboardMemberSearchParts = window.__TM_DashboardMemberSearchParts || {};
    Object.assign(window.__TM_DashboardMemberSearchParts, {
    _getMemberSearchPerPage() {
        const width = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1024;
        if (width < 640) return 3;
        if (width < 1024) return 4;
        return 8;
    },

    async tambahWaktuMember() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        let groups = [];
        try {
            const [memberData, grupData] = await Promise.all([
                API.member.list({ per_page: 9999 }),
                API.grup.list()
            ]);
            this._searchMembers = memberData.members || [];
            groups = grupData.grup || grupData || [];
        } catch (_) {
            this._searchMembers = [];
        }

        if (this._searchMembers.length === 0) {
            return Toast.error('Tidak ada member terdaftar');
        }

        this._searchFiltered = [...this._searchMembers];
        this._searchPage = 1;
        this._searchPerPage = this._getMemberSearchPerPage();
        this._selectedGrup = '';

        const grupOptions = groups.map(g => `<option value="${g.nama.toLowerCase()}">${g.nama.toUpperCase()}</option>`).join('');

        const html = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3.5 sm:p-5 md:p-6 max-w-2xl md:max-w-3xl lg:max-w-4xl xl:max-w-5xl w-[95vw] sm:w-[calc(100%-2rem)] md:w-full h-[88vh] max-h-[760px] flex flex-col my-auto shadow-2xl relative overflow-hidden">
                <!-- Header (Fixed) -->
                <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#1c1c1c] shrink-0">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                            <svg class="w-5 h-5 text-neutral-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                        </div>
                        <div>
                            <h3 class="text-sm sm:text-base md:text-lg font-bold text-neutral-200 uppercase tracking-wider">Tambah Waktu Member</h3>
                            <p class="text-[11px] sm:text-xs text-neutral-500 mt-0.5 font-mono">Cari member, lalu pilih paket billing</p>
                        </div>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-9 h-9 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-xl leading-none">&times;</button>
                </div>

                <!-- Search & Filters (Fixed) -->
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 mb-3.5 shrink-0">
                    <div class="sm:col-span-8">
                        <label class="text-[11px] sm:text-xs text-neutral-400 font-bold uppercase tracking-wider mb-1.5 block">Cari Member</label>
                        <div class="relative">
                            <input type="text" id="member-search-input-dash" placeholder="Ketik nama atau username..."
                                class="w-full pl-9 pr-4 py-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs sm:text-sm text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-neutral-400 focus:ring-1 focus:ring-neutral-400 font-bold transition-all"
                                 data-on-input="Dashboard._handleMemberSearchInput">
                            <svg class="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </div>
                    </div>
                    <div class="sm:col-span-4">
                        <label class="text-[11px] sm:text-xs text-neutral-400 font-bold uppercase tracking-wider mb-1.5 block">Filter Zona / Grup</label>
                        <select id="member-search-grup-dash"  data-on-change="Dashboard._handleGrupFilterChange"
                            class="w-full px-3.5 py-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs sm:text-sm text-neutral-200 focus:outline-none focus:border-neutral-400 focus:ring-1 focus:ring-neutral-400 font-bold transition-all">
                            <option value="">Semua Grup</option>
                            ${grupOptions}
                        </select>
                    </div>
                </div>

                <!-- Member List Section (Scrollable) -->
                <div class="flex-1 min-h-0 flex flex-col">
                    <div class="flex items-center justify-between mb-2 shrink-0">
                        <label class="text-[11px] sm:text-xs md:text-sm text-neutral-400 font-bold uppercase tracking-wider font-mono">Pilih Member</label>
                        <span id="member-search-count-badge" class="text-[10px] sm:text-xs text-neutral-500 font-mono font-medium">${this._searchPerPage} Member per Halaman</span>
                    </div>
                    <div id="member-search-results" class="space-y-2 flex-1 min-h-0 overflow-y-auto pr-1.5 scrollbar-thin">
                        <div class="flex justify-center py-12">
                            <div class="w-6 h-6 border-2 border-[#2a2a2a] border-t-neutral-100 rounded-full animate-spin"></div>
                        </div>
                    </div>
                </div>

                <!-- Footer: Pagination & Batal (Fixed at bottom) -->
                <div class="shrink-0 mt-4 pt-3 border-t border-[#1c1c1c]">
                    <div id="member-search-pagination" class="flex items-center justify-between min-h-[34px]">
                    </div>
                    <div class="flex justify-end mt-2.5">
                        <button  data-on-click="Modal.closeModal" class="px-5 py-2 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs sm:text-sm font-bold rounded transition-colors">Batal</button>
                    </div>
                </div>
            </div>`;

        Modal.show(html);
        this._renderMemberSearch();
    },

    _handleGrupFilterChange() {
        const select = document.getElementById('member-search-grup-dash');
        this._selectedGrup = select ? select.value : '';
        this._applyFilters();
    },

    _applyFilters() {
        let filtered = [...this._searchMembers];

        if (this._selectedGrup) {
            filtered = filtered.filter(m => {
                const grupName = (typeof m.grup === 'object' ? (m.grup.nama || '').toLowerCase() : (m.grup || '').toLowerCase());
                const selected = (this._selectedGrup || '').toLowerCase();
                return grupName === selected;
            });
        }

        const query = document.getElementById('member-search-input-dash')?.value?.toLowerCase().trim() || '';
        if (query) {
            filtered = filtered.filter(m => {
                const username = (m.username || '').toLowerCase();
                const nama = (m.nama_lengkap || '').toLowerCase();
                return username.includes(query) || nama.includes(query);
            });
        }

        this._searchFiltered = filtered;
        this._searchPage = 1;
        this._renderMemberSearch();
    },

    _handleMemberSearchInput() {
        clearTimeout(this._searchDebounceTimer);
        this._searchDebounceTimer = setTimeout(() => {
            this._applyFilters();
        }, 500);
    },
    });
})();
