// app/static/js/kasir/modules/member/load.js

(function () {
    window.__TM_MemberLoad = {
    reloadArsip(items) {
        const el = document.getElementById('member-arsip-list');
        if (this.arsipMode && el) return ArsipList.mount({ res: 'member', container: el, items });
    },

    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('member-table').classList.toggle('hidden', arsip);
        document.getElementById('member-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('member-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('member-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.setGrup(arsip ? (this.currentGrupId || null) : null);
        if (arsip) {
            ArsipList.onChanged(async () => {
                const items = await ArsipList.fetch('member');
                await this._loadArsipGroups(items);
                this.reloadArsip(items);
                this.load(true);
            });
            this._loadArsipGroups().then(items => { if (this.arsipMode) this.reloadArsip(items); });
        } else {
            ArsipList.onChanged(null);
            this.currentGrupId = '';
            this.renderGroupTabs(this.arsipMode ? (this._arsipGroups || []) : (this._allGroups || []));
            this.load(true);
        }
    },

    getAdaptivePerPage() {
        const width = window.innerWidth;
        if (width >= 1536) return 10; // 2xl (10 baris, fit to screen)
        if (width >= 1280) return 8;  // xl (8 baris)
        if (width >= 768)  return 7;  // md, lg
        return 5;                     // < md
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'member') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.currentPage = 1;
                this.load();
            }
            const paketPerPage = window.innerWidth >= 1536 ? 6 : (window.innerWidth >= 1024 ? 5 : (window.innerWidth >= 640 ? 4 : 3));
            if (document.getElementById('mem-paket-cards') && typeof MemberRefill !== 'undefined' && MemberRefill._paketPerPage !== paketPerPage) {
                MemberRefill._paketPerPage = paketPerPage;
                MemberRefill._paketPage = 1;
                MemberRefill._renderPaketList();
            }
        }, 200));
    },

    resetFilters() {
        this.currentPage = 1;
        this.perPage = this.getAdaptivePerPage();
        this.searchQuery = '';
        this.currentGrupId = '';
        const searchInput = document.getElementById('member-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('member-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'member') return;
        const modalTambah = document.getElementById('modal-tambah-member');
        const modalPaket = document.getElementById('modal-tambah-paket-member');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalTambah && !modalTambah.classList.contains('hidden')) ||
            (modalPaket && !modalPaket.classList.contains('hidden')) ||
            isAppModalOpen) {
            return;
        }
        return this.load(true);
    },

    async load(isSilent = false) {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();

        const area = document.getElementById('member-table');
        if (area && !isSilent && (!this.allMembers || this.allMembers.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.memberTable(this.getAdaptivePerPage());
        }

        try {
            const [memberData, grupData] = await Promise.all([
                API.member.list({
                    q: this.searchQuery,
                    page: this.currentPage,
                    per_page: this.perPage,
                    grup_id: this.currentGrupId
                }),
                API.grup.list()
            ]);

            const fetchedMembers = memberData.members || [];
            const newFingerprint = JSON.stringify({
                q: this.searchQuery,
                page: this.currentPage,
                per_page: this.perPage,
                grup: this.currentGrupId,
                members: fetchedMembers.map(m => ({ id: m.id, saldo: m.saldo, sisa_waktu_display: m.sisa_waktu_display, status: m.status }))
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;

            this.allMembers = fetchedMembers;
            this.totalPages = memberData.pages || 1;
            this.totalRecords = memberData.total || 0;
            this.currentPage = memberData.current_page || 1;
            this._grupCounts = memberData.grup_counts || {};

            const groups = grupData.grup || grupData.grup_list || grupData || [];
            this._allGroups = groups.slice().sort((a, b) => Number(a.id) - Number(b.id))
                .filter(g => (this._grupCounts[String(g.id)] || 0) > 0 || String(g.id) === String(this.currentGrupId));
            this.renderGroupTabs(this._allGroups);

            const addGrupSelect = document.getElementById('inp-mem-grup');
            if (addGrupSelect && !isSilent) {
                addGrupSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }

            this.render(this.allMembers, memberData);
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat member');
            }
        }
    },

    async _loadArsipGroups(items) {
        if (!this.arsipMode) return items;
        try {
            const grupData = await API.grup.list({ include_arsip: true });
            const list = items || await ArsipList.fetch('member');
            this._arsipGroups = (grupData.grup || grupData.grup_list || grupData || [])
                .slice().sort((a, b) => Number(a.id) - Number(b.id));
            this._arsipCounts = ArsipList.counts(list);
            // Chip hanya grup yang punya member terarsip, seperti tab arsip terpusat.
            this._arsipGroups = this._arsipGroups.filter(g => this._arsipCounts[String(g.id)] > 0);
            if (this.currentGrupId && !this._arsipCounts[String(this.currentGrupId)]) {
                this.currentGrupId = '';
                ArsipList.setGrup(null);
            }
            this.renderGroupTabs(this.arsipMode ? this._arsipGroups : (this._allGroups || []));
            return list;
        } catch (e) { return items; }
    },
    };
})();
