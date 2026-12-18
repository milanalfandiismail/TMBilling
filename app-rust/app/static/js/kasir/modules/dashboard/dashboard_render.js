// app/static/js/kasir/modules/dashboard/dashboard_render.js

(function () {
    window.__TM_DashboardParts = window.__TM_DashboardParts || {};
    Object.assign(window.__TM_DashboardParts, {
    _hasStructureChanged(oldData, newData) {
        if (!oldData || !newData) return true;
        if (!oldData.pc_list || !newData.pc_list) return true;
        if (oldData.pc_list.length !== newData.pc_list.length) return true;

        const oldGroups = Array.isArray(oldData.by_grup)
            ? oldData.by_grup.slice().sort().join(',')
            : Object.keys(oldData.by_grup || {}).sort().join(',');
        const newGroups = Array.isArray(newData.by_grup)
            ? newData.by_grup.slice().sort().join(',')
            : Object.keys(newData.by_grup || {}).sort().join(',');
        if (oldGroups !== newGroups) return true;

        const oldMap = {};
        oldData.pc_list.forEach(p => { if (p && p.id != null) oldMap[p.id] = p; });

        for (let i = 0; i < newData.pc_list.length; i++) {
            const newPc = newData.pc_list[i];
            const oldPc = oldMap[newPc.id];
            if (!oldPc || oldPc.grup !== newPc.grup || oldPc.pos_x !== newPc.pos_x || oldPc.pos_y !== newPc.pos_y || oldPc.status !== newPc.status) {
                return true;
            }
        }
        return false;
    },

    _render(data, forceFull = false, previousData = null) {
        const container = document.getElementById('pc-area');
        const mapContainer = document.getElementById('map-view-container');
        if (mapContainer) mapContainer.classList.add('hidden');
        if (container) container.classList.remove('hidden');

        const prev = previousData || this._prevRenderedData || this.lastData;
        const hasRenderedCards = Boolean(document.querySelector('.pc-card-item'));
        const structureChanged = forceFull || !hasRenderedCards || this._hasStructureChanged(prev, data);

        if (structureChanged) {
            this.render(data);
            this.renderTabs(data);
            // Segera sync border color setelah full re-render agar warna grup tampil langsung tanpa jeda
            if (typeof this.syncLiveCards === 'function') {
                this.syncLiveCards(data);
            }
        } else if (typeof this.syncLiveCards === 'function') {
            this.syncLiveCards(data);
        }

        this._prevRenderedData = JSON.parse(JSON.stringify({
            pc_list: data.pc_list ? data.pc_list.map(p => ({ id: p.id, grup: p.grup, pos_x: p.pos_x, pos_y: p.pos_y })) : [],
            by_grup: data.by_grup ? Object.keys(data.by_grup) : []
        }));

        this.updateStats();

        // Live In-Place Sync ke modal detail PC dan modal tambah waktu jika sedang terbuka
        if (typeof DashboardDetailModal !== 'undefined' && DashboardDetailModal.syncLive) {
            DashboardDetailModal.syncLive(data.pc_list);
        }
        if (typeof TambahModal !== 'undefined' && TambahModal.syncLive) {
            TambahModal.syncLive(data.pc_list);
        }
    },

    openPcModal(pcId, kode) {
        this.showDetail(pcId);
    },


    updateHeaderOmzet(billing, kantin, total) {
        const billingEl = document.getElementById('header-omzet-billing');
        const kantinEl = document.getElementById('header-omzet-kantin');
        const totalEl = document.getElementById('header-omzet-value');

        const billingMobileEl = document.getElementById('dashboard-omzet-billing-mobile');
        const kantinMobileEl = document.getElementById('dashboard-omzet-kantin-mobile');
        
        const format = (val) => typeof Utils !== 'undefined' && Utils.formatRupiah ? Utils.formatRupiah(val || 0) : `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

        const formattedBilling = format(billing);
        const formattedKantin = format(kantin);
        const formattedTotal = format(total !== undefined ? total : (Number(billing || 0) + Number(kantin || 0)));

        if (billingEl) billingEl.innerText = formattedBilling;
        if (kantinEl) kantinEl.innerText = formattedKantin;
        if (totalEl) totalEl.innerText = formattedTotal;

        if (billingMobileEl) billingMobileEl.innerText = formattedBilling;
        if (kantinMobileEl) kantinMobileEl.innerText = formattedKantin;
    },
    });
})();
