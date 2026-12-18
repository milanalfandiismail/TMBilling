// static/js/kasir/modules/maintenance/create.js
(function () {
    window.__TM_Maintenance = window.__TM_Maintenance || {};
    window.__TM_Maintenance.create = {
        openCreateModal() {
            document.getElementById('modal-create-ticket')?.classList.remove('hidden');
        },

        closeCreateModal() {
            document.getElementById('modal-create-ticket')?.classList.add('hidden');
            document.getElementById('form-create-ticket')?.reset();
            
            const valInput = document.getElementById('maint-input-pc-val');
            const labelSpan = document.getElementById('label-maint-input-pc');
            if (valInput) valInput.value = '';
            if (labelSpan) labelSpan.innerText = '-- Pilih Unit PC --';
        },

        async submitCreate(e) {
            e.preventDefault();
            try {
                const pcId = document.getElementById('maint-input-pc-val').value;
                const kategori = document.getElementById('maint-input-kategori').value;
                const prioritas = document.getElementById('maint-input-prioritas').value;
                const judul = document.getElementById('maint-input-judul').value.trim();
                const deskripsi = document.getElementById('maint-input-deskripsi').value.trim();

                if (!pcId) {
                    Toast.error('Harap pilih unit PC.');
                    return;
                }
                if (!judul || judul.length < 3 || judul.length > 150) {
                    Toast.error('Judul kendala harus antara 3 sampai 150 karakter.');
                    return;
                }
                if (deskripsi.length > 5000) {
                    Toast.error('Deskripsi kendala maksimal 5000 karakter.');
                    return;
                }

                const res = await API.request('/api/v1/kasir/maintenance/create', {
                    method: 'POST',
                    body: JSON.stringify({ pc_id: pcId, kategori, prioritas, judul, deskripsi })
                });

                if (res && res.success) {
                    Toast.success('Laporan perbaikan berhasil dikirim.');
                    this.closeCreateModal();
                    await this.init();
                } else {
                    Toast.error((res && res.error) || 'Gagal mengirim laporan perbaikan.');
                }
            } catch (err) {
                Toast.error(err.message || 'Gagal mengirim laporan perbaikan.');
            }
        },
    };
})();
