(function () {
    window.__TM_GrupParts = window.__TM_GrupParts || {};
    Object.assign(window.__TM_GrupParts, {
    async add() {
        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const data = {
            nama: (get('modal-grup-nama', 'inp-grup-nama') || {}).value?.trim() || '',
            keterangan: (get('modal-grup-ket', 'inp-grup-ket') || {}).value?.trim() || '',
            warna: (get('modal-grup-warna', 'inp-grup-warna') || {}).value || '#888888'
        };
        if (!data.nama) return Toast.error("Nama grup wajib diisi");
        if (data.nama.length < 2 || data.nama.length > 30) return Toast.error("Nama grup harus 2 - 30 karakter");
        if (data.keterangan && data.keterangan.length > 200) return Toast.error("Keterangan grup maksimal 200 karakter");

        try {
            await API.grup.create(data);
            Toast.success(`Grup ${data.nama} berhasil disimpan`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async edit(id) {
        const get = (modalId) => document.getElementById(modalId);
        const data = {
            nama: get('modal-grup-nama')?.value?.trim() || '',
            keterangan: get('modal-grup-ket')?.value?.trim() || '',
            warna: get('modal-grup-warna')?.value || '#888888'
        };
        data.nama = data.nama.replace(/^"+|"+$/g, ' ').trim();
        data.keterangan = data.keterangan.replace(/^"+|"+$/g, ' ').trim();

        const oldNama = get('modal-grup-old-nama')?.value;

        if (!data.nama) return Toast.error("Nama grup wajib diisi");
        if (data.nama.length < 2 || data.nama.length > 30) return Toast.error("Nama grup harus 2 - 30 karakter");
        if (data.keterangan && data.keterangan.length > 200) return Toast.error("Keterangan grup maksimal 200 karakter");

        try {
            await API.grup.update(id, data);
            
            // Migrate grid layout and sort settings in dashboard if group name changes
            if (oldNama && data.nama && data.nama !== oldNama) {
                const oldGrid = localStorage.getItem('map_grid_' + oldNama);
                if (oldGrid) localStorage.setItem('map_grid_' + data.nama, oldGrid);
                
                const oldSort = localStorage.getItem('map_autosort_' + oldNama);
                if (oldSort) localStorage.setItem('map_autosort_' + data.nama, oldSort);

                localStorage.removeItem('map_grid_' + oldNama);
                localStorage.removeItem('map_autosort_' + oldNama);
            }

            Toast.success(`Grup ${data.nama} berhasil diperbarui`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async delete(id, nama) {
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-300 font-semibold mb-1">Hapus permanen grup <span class="text-neutral-100 font-bold uppercase font-mono">${Utils.escapeHtml(nama)}</span>?</p><p class="text-[11px] sm:text-xs text-neutral-500">Pastikan tidak ada PC atau Paket yang masih terikat dengan grup ini.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.grup.delete(id);
                Toast.success("Grup berhasil dihapus");
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        }, null, { requireCheck: "Saya paham data ini dihapus permanen dan tidak bisa dikembalikan." });
    },

    async archive(id, nama) {
        Modal.confirm(`Arsipkan grup ${nama}? PC, paket, dan member di grup ini ikut diarsipkan. Pulihkan manual dari tab arsipnya.`, async () => {
            try {
                await API.grup.archive(id);
                Toast.success("Grup berhasil diarsipkan");
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    updateAllDropdowns(list) {
        const modalOptions = list.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
        ['inp-pc-grup', 'inp-batch-grup', 'inp-paket-grup', 'inp-mem-grup', 'inp-member-grup'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = modalOptions;
        });

        const filterOptions = '<option value="">Semua Grup</option>' + list.map(g => `<option value="${Utils.escapeHtml(g.id)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
        ['pc-grup-filter-select', 'paket-grup-filter-select', 'member-grup-filter-select'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const currentVal = el.value;
                el.innerHTML = filterOptions;
                if (currentVal) el.value = currentVal;
            }
        });
    },
    });
})();
