// static/js/kasir/modules/maintenance/api.js
(function () {
    window.__TM_Maintenance = window.__TM_Maintenance || {};
    window.__TM_Maintenance.api = {
        async loadPCs() {
            try {
                const res = await API.request('/api/v1/kasir/pc/');
                if (res && res.pc_list) {
                    this.pcs = res.pc_list;
                    this.renderPCSelectGrid();
                }
            } catch (err) {
                console.error('Gagal memuat list PC untuk Maintenance:', err);
            }
        },

        refreshLive() {
            if (typeof App !== 'undefined' && App.currentTab !== 'maintenance') return;
            const modalCreate = document.getElementById('modal-tambah-tiket');
            const modalDetail = document.getElementById('modal-detail-tiket');
            const modalPC = document.getElementById('modal-select-pc');
            const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
            if ((modalCreate && !modalCreate.classList.contains('hidden')) ||
                (modalDetail && !modalDetail.classList.contains('hidden')) ||
                (modalPC && !modalPC.classList.contains('hidden')) ||
                isAppModalOpen) {
                return;
            }
            return this.load(true);
        },

        async load(isSilent = false) {
            const tbody = document.getElementById('maintenance-tickets-tbody');
            if (tbody && !isSilent && (!this.tickets || this.tickets.length === 0) && typeof Skeleton !== 'undefined') {
                tbody.innerHTML = Skeleton.tableRows(5, 5);
            }

            try {
                const status = document.getElementById('maint-filter-status')?.value || '';
                const pcId = document.getElementById('maint-filter-pc-val')?.value || '';
                
                let url = '/api/v1/kasir/maintenance/list?limit=100';
                if (status) url += `&status=${status}`;
                if (pcId) url += `&pc_id=${pcId}`;
                
                const res = await API.request(url);
                if (res && res.success) {
                    const tickets = res.tickets || [];
                    const newFingerprint = JSON.stringify({
                        status,
                        pcId,
                        tickets: tickets.map(t => ({ id: t.id, status: t.status, prioritas: t.prioritas, updated: t.updated_at }))
                    });

                    if (isSilent && this._lastFingerprint === newFingerprint) {
                        return; // Data tidak berubah
                    }
                    this._lastFingerprint = newFingerprint;

                    this.tickets = tickets;
                    this.totalPages = Math.ceil(this.tickets.length / this.perPage) || 1;
                    if (!isSilent) {
                        this.currentPage = Math.max(1, Math.min(this.currentPage, this.totalPages));
                    } else if (this.currentPage > this.totalPages) {
                        this.currentPage = this.totalPages;
                    }
                    this.renderTickets();
                    this.updateStats();
                }
            } catch (err) {
                if (!isSilent) {
                    Toast.error('Gagal mengambil data tiket perawatan.');
                }
            }
        },
    };
})();
