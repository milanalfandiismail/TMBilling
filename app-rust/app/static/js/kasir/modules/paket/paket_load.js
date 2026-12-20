// app/static/js/kasir/modules/paket/paket_load.js
// Submodul load data Paket; dimuat sebelum index.js
(function () {
    window.__TM_PaketParts = window.__TM_PaketParts || {};
    Object.assign(window.__TM_PaketParts, {
    async load(isSilent = false, skipArsip = false) {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();

        const area = document.getElementById('paket-table');
        if (area && !isSilent && (!this._allPaketList || this._allPaketList.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.paketTable(this.getAdaptivePerPage());
        }

        const reqSeq = (this._loadSeq = (this._loadSeq || 0) + 1);
        const searchChanged = this._arsipQuery !== this.searchQuery;
        this._arsipQuery = this.searchQuery;
        try {
            const [grupResponse, data] = await Promise.all([
                API.grup.list(),
                API.paket.list({
                    q: this.searchQuery || ''
                })
            ]);
            if (reqSeq !== this._loadSeq) return;

            const list = data.paket || [];
            const rawGroups = grupResponse.grup || grupResponse.grup_list || [];
            // Urutkan grup berdasarkan ID ASC
            const groups = [...rawGroups].sort((a, b) => Number(a.id) - Number(b.id));
            this.groups = groups;

            if (this.currentGrupId && !groups.some(g => Number(g.id) === Number(this.currentGrupId))) {
                this.currentGrupId = '';
            }

            const newFingerprint = JSON.stringify({
                q: this.searchQuery,
                grup: this.currentGrupId,
                groups: groups.map(g => ({ id: g.id, nama: g.nama })),
                items: list.map(p => ({ id: p.id, nama: p.nama, harga: p.harga, durasi: p.durasi_menit, grup_id: p.grup_id, aktif: p.aktif }))
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._allPaketList = list;

            // Update dropdown grup pada modal tambah jika ada
            const addSelect = document.getElementById('inp-paket-grup');
            if (addSelect && !isSilent) {
                addSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const modalAddSelect = document.getElementById('modal-paket-grup');
            if (modalAddSelect && !isSilent) {
                modalAddSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }

            // Render Tab Pills Grup & Konten Tabel Grup Aktif
            this.renderTabs();
            this.renderActiveGroup();
            if (this.arsipMode && !skipArsip) {
                if (searchChanged) this._resetArsipPage();
                this.reloadArsip();
            }
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat paket');
            }
        }
    },

    reloadArsip(items) {
        if (!this.arsipMode) return Promise.resolve();
        const container = document.getElementById('paket-arsip-list');
        if (!container) return Promise.resolve();
        return ArsipList.mount({ res: 'paket', container, items });
    },

    async _refreshArsipAfterChange() {
        if (!this.arsipMode) return;
        const items = await ArsipList.fetch('paket');
        await this._loadArsipGroups(items);
        await this.reloadArsip(items);
        await this.load(true, true);
    },

    _resetArsipPage() {
        const state = ArsipList._state && ArsipList._state('paket-arsip-list');
        if (state) state.page = 1;
    },

    async _loadArsipGroups(items) {
        if (!this.arsipMode) return items;
        try {
            const grupData = await API.grup.list({ include_arsip: true });
            const list = items || await ArsipList.fetch('paket');
            this._arsipGroups = (grupData.grup || grupData.grup_list || grupData || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this._arsipCounts = ArsipList.counts(list);
            if (this.arsipMode && this.currentGrupId && !this._arsipCounts[String(this.currentGrupId)]) {
                this.currentGrupId = '';
                ArsipList.setGrup(null);
            }
            this.renderTabs();
            return list;
        } catch (e) { return items; }
    },
    });
})();
