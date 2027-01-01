(function () {
    window.__TM_MonitorParts = window.__TM_MonitorParts || {};
    Object.assign(window.__TM_MonitorParts, {
    populateGroupFilter(data) {
        const select = document.getElementById('monitor-group-filter');
        if (!select) return;

        const currentVal = select.value || this.filterGroup || 'all';
        const groupMap = new Map();

        (data || []).forEach(m => {
            const gid = m.pc_grup_id !== null && m.pc_grup_id !== undefined ? String(m.pc_grup_id) : '0';
            const gname = m.pc_grup_nama || 'REGULER';
            if (!groupMap.has(gid)) {
                groupMap.set(gid, { id: Number(gid), name: gname });
            }
        });

        const sortedGroups = Array.from(groupMap.values()).sort((a, b) => a.id - b.id);

        let optionsHtml = '<option value="all">Semua Grup</option>';
        sortedGroups.forEach(g => {
            optionsHtml += `<option value="${g.id}">${Utils.escapeHtml(g.name.toUpperCase())}</option>`;
        });

        select.innerHTML = optionsHtml;
        if (sortedGroups.some(g => String(g.id) === currentVal) || currentVal === 'all') {
            select.value = currentVal;
            this.filterGroup = currentVal;
        } else {
            select.value = 'all';
            this.filterGroup = 'all';
        }
    },

    onGroupFilterChange(val) {
        this.filterGroup = val;
        this._lastFingerprint = null;
        if (this._lastData && this._lastData.length > 0) {
            this.renderTable(this._lastData);
        }
    },

    async load(isSilent = false) {
        // Data hardware berubah tiap 2-5 detik; poll 1 detik membuang request.
        const nowTs = Date.now();
        if (isSilent && this._lastFetchTs && nowTs - this._lastFetchTs < 2000) return;
        this._lastFetchTs = nowTs;

        const container = document.getElementById('monitor-table');
        if (container && !isSilent && (!this._lastData || this._lastData.length === 0) && typeof Skeleton !== 'undefined') {
            container.innerHTML = Skeleton.monitorRows(8);
        }

        try {
            const result = await window.API.monitor.all();
            if (result.success) {
                const data = result.data || [];
                this.populateGroupFilter(data);

                const newFingerprint = JSON.stringify(data.map(d => ({
                    id: d.id,
                    pc: d.pc_kode,
                    cpu_temp: d.cpu_temp,
                    cpu_usage: d.cpu_usage,
                    ram_usage: d.ram_usage,
                    gpu_temp: d.gpu_temp,
                    last_update: d.last_update_display || d.last_update,
                    hardware_last_sync: d.hardware_last_sync_display || d.hardware_last_sync
                }))) + `_group_${this.filterGroup}`;
                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }
                this._lastFingerprint = newFingerprint;
                this._lastData = data;

                this.renderTable(data);
            } else if (!isSilent) {
                Toast.error("Gagal memuat hardware monitor");
            }
        } catch (error) {
            if (!isSilent) {
                Toast.error("Gagal memuat hardware monitor");
                if (container) container.innerHTML = '<div class="text-center py-10 text-red-400 text-sm">Gagal memuat data.</div>';
            }
        }
    },

    refreshLive() {
        if (App.currentTab !== 'monitor') return;
        return this.load(true);
    },

    async deleteData(hardwareId, pcKode) {
        if (!confirm(`Apakah Anda yakin ingin membersihkan data sensor hardware untuk PC ${pcKode}? (Tindakan ini hanya menghapus data sensor lama di dashboard, tidak menghapus unit PC)`)) {
            return;
        }
        try {
            const result = await window.API.monitor.delete(hardwareId);
            if (result.success) {
                Toast.success(`Data sensor PC ${pcKode} berhasil dibersihkan`);
                this.load(); // Refresh table
            } else {
                Toast.error(result.error || "Gagal menghapus data sensor");
            }
        } catch (error) {
            Toast.error(error.message || "Gagal menghapus data sensor");
        }
    },
    });
})();
