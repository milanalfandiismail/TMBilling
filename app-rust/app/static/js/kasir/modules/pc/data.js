(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    async load(isSilent = false) {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();

        const area = document.getElementById('pc-table');
        if (!area) return;
        if (!isSilent && (!this._allPcs || this._allPcs.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.pcManagementGrid(this.getAdaptivePerPage());
        }

        const reqSeq = (this._loadSeq = (this._loadSeq || 0) + 1);
        try {
            const [grupResponse, data] = await Promise.all([
                API.grup.list(),
                API.pc.list({
                    q: this.searchQuery || ''
                })
            ]);
            if (reqSeq !== this._loadSeq) return;

            const pcs = data.pc_list || [];
            const rawGroups = grupResponse.grup || grupResponse.grup_list || [];
            const groups = [...rawGroups].sort((a, b) => Number(a.id) - Number(b.id));
            this.groups = groups;

            if (this.currentGrupId && !groups.some(g => Number(g.id) === Number(this.currentGrupId))) {
                this.currentGrupId = '';
            }

            const newFingerprint = JSON.stringify({
                q: this.searchQuery,
                grup: this.currentGrupId,
                groups: groups.map(g => ({ id: g.id, nama: g.nama })),
                pcs: pcs.map(p => ({ id: p.id, status: p.status, koneksi: p.status_koneksi, ip: p.ip_address, mode: p.is_admin_mode, grup_id: p.grup_id, aktif: p.aktif }))
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                if (this.arsipMode) this.mountArsip();
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._allPcs = pcs;

            const addSelect = document.getElementById('inp-pc-grup');
            if (addSelect && !isSilent) {
                addSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const modalAddSelect = document.getElementById('modal-pc-grup');
            if (modalAddSelect && !isSilent) {
                modalAddSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const batchSelect = document.getElementById('inp-batch-grup');
            if (batchSelect && !isSilent) {
                batchSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const modalBatchSelect = document.getElementById('modal-batch-grup');
            if (modalBatchSelect && !isSilent) {
                modalBatchSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }

            this.renderTabs();
            this.renderActiveGroup();
            if (this.arsipMode) this.mountArsip();
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat daftar PC');
            }
        }
    },

    async _loadArsipGroups() {
        if (!this.arsipMode) return;
        try {
            const grupData = await API.grup.list({ include_arsip: true });
            this._arsipGroups = (grupData.grup || grupData.grup_list || grupData || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this._arsipCounts = ArsipList.counts(await ArsipList.fetch('pc'));
            this.renderTabs();
            if (this.arsipMode && this.currentGrupId && !this._arsipCounts[String(this.currentGrupId)]) {
                this.currentGrupId = '';
                ArsipList.setGrup(null);
                this.renderTabs();
                ArsipList.mount({ res: 'pc', container: document.getElementById('pc-arsip-list') });
            }
        } catch (e) { /* daftar grup arsip opsional */ }
    },
    });
})();
