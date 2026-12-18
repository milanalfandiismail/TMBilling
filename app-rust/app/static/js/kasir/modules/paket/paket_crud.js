// app/static/js/kasir/modules/paket/paket_crud.js
// Submodul aksi CRUD/form Paket; dimuat sebelum index.js
(function () {
    window.__TM_PaketParts = window.__TM_PaketParts || {};
    Object.assign(window.__TM_PaketParts, {
    async add() {
        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const data = {
            nama: (get('modal-paket-nama', 'inp-paket-nama') || {}).value?.trim() || '',
            grup: (get('modal-paket-grup', 'inp-paket-grup') || {}).value || '',
            durasi_menit: parseInt((get('modal-paket-durasi', 'inp-paket-durasi') || {}).value || '0'),
            harga: parseInt(((get('modal-paket-harga', 'inp-paket-harga') || {}).value || '0').replace(/\./g, '')),
            kadaluarsa_hari: parseInt((get('modal-paket-kadaluarsa', 'inp-paket-kadaluarsa') || {}).value || '30')
        };
        if (!data.nama) return Toast.error('Nama paket wajib diisi');
        if (data.nama.length < 2 || data.nama.length > 50) return Toast.error('Nama paket harus 2 - 50 karakter');
        if (isNaN(data.durasi_menit) || data.durasi_menit < 1 || data.durasi_menit > 14400) return Toast.error('Durasi harus antara 1 - 14.400 menit');
        if (isNaN(data.harga) || data.harga < 0 || data.harga > 1000000000) return Toast.error('Harga tidak valid (maks. Rp1.000.000.000)');
        if (isNaN(data.kadaluarsa_hari) || data.kadaluarsa_hari < 1 || data.kadaluarsa_hari > 3650) return Toast.error('Masa aktif harus antara 1 - 3.650 hari');

        try {
            await API.paket.create(data);
            Toast.success(`Paket ${data.nama} berhasil dibuat`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async edit(id) {
        try {
            const [paketResponse, grupResponse] = await Promise.all([
                API.paket.list(),
                API.grup.list()
            ]);
            const listPaket = paketResponse.paket || paketResponse.paket_list || [];
            const paket = listPaket.find(p => p.id === id);
            if (!paket) return Toast.error('Paket tidak ditemukan');
            const groups = (grupResponse.grup || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this.showEditModal(paket, groups);
        } catch (err) {
            Toast.error('Gagal memuat data edit');
        }
    },

    async doEdit(id) {
        const data = {
            nama: document.getElementById('edit-paket-nama')?.value?.trim() || '',
            durasi_menit: parseInt(document.getElementById('edit-paket-durasi')?.value || '0'),
            harga: parseInt((document.getElementById('edit-paket-harga')?.value || '0').replace(/\./g, '')),
            kadaluarsa_hari: parseInt(document.getElementById('edit-paket-kadaluarsa')?.value || '30')
        };
        if (!data.nama) return Toast.error('Nama paket wajib diisi');
        if (data.nama.length < 2 || data.nama.length > 50) return Toast.error('Nama paket harus 2 - 50 karakter');
        if (isNaN(data.durasi_menit) || data.durasi_menit < 1 || data.durasi_menit > 14400) return Toast.error('Durasi harus antara 1 - 14.400 menit');
        if (isNaN(data.harga) || data.harga < 0 || data.harga > 1000000000) return Toast.error('Harga tidak valid (maks. Rp1.000.000.000)');
        if (isNaN(data.kadaluarsa_hari) || data.kadaluarsa_hari < 1 || data.kadaluarsa_hari > 3650) return Toast.error('Masa aktif harus antara 1 - 3.650 hari');

        try {
            await API.paket.update(id, data);
            Toast.success('Paket berhasil diperbarui');
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async delete(id, nama) {
        const message = `<div class="text-center"><p class="text-xs lg:text-base text-neutral-400">Hapus permanen paket <span class="font-mono font-bold text-neutral-100">${Utils.escapeHtml(nama || '')}</span>? Riwayat transaksi tetap ada tanpa referensi paket.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.paket.delete(id, nama);
                Toast.success('Paket berhasil dihapus');
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archive(id) {
        const message = '<div class="text-center"><p class="text-xs lg:text-base text-neutral-400">Arsipkan paket ini? Paket tidak lagi muncul di pilihan kasir.</p></div>';
        Modal.confirm(message, async () => {
            try {
                await API.paket.archive(id);
                Toast.success('Paket diarsipkan');
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    clearForm() {
        ['inp-paket-nama', 'inp-paket-durasi', 'inp-paket-harga'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const kadal = document.getElementById('inp-paket-kadaluarsa');
        if (kadal) kadal.value = '30';
    },

    suggestName(isEdit = false) {
        const prefix = isEdit ? 'edit' : 'inp';
        const grupEl = document.getElementById(`${prefix}-paket-grup`);
        const durasiEl = document.getElementById(`${prefix}-paket-durasi`);
        const namaEl = document.getElementById(`${prefix}-paket-nama`);
        if (!grupEl || !durasiEl || !namaEl) return;
        const grup = grupEl.value;
        const durasi = parseInt(durasiEl.value);
        if (grup && !isNaN(durasi)) {
            let textDurasi = "";
            if (durasi >= 60) {
                const jam = durasi / 60;
                textDurasi = Number.isInteger(jam) ? `${jam} Jam` : `${jam.toFixed(1)} Jam`;
            } else {
                textDurasi = `${durasi} Menit`;
            }
            namaEl.value = `${grup.toUpperCase()} - ${textDurasi}`;
        }
    }
    });
})();
