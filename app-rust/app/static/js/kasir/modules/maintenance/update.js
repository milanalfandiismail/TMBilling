// static/js/kasir/modules/maintenance/update.js
(function () {
    window.__TM_Maintenance = window.__TM_Maintenance || {};
    window.__TM_Maintenance.update = {
        async changeStatus(ticketId, newStatus) {
            if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
                Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
                return;
            }
            try {
                const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}/status`, {
                    method: 'PUT',
                    body: JSON.stringify({ status: newStatus })
                });
                if (res && res.success) {
                    Toast.success(`Status tiket perbaikan berhasil diubah.`);
                    await this.init();
                }
            } catch (err) {
                Toast.error(err.message || 'Gagal merubah status tiket.');
            }
        },

        openUpdateModal(ticketId, currentStatus) {
            if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
                Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
                return;
            }
            document.getElementById('maint-update-id').value = ticketId;
            const ticket = this.tickets.find(t => t.id === ticketId);
            if (ticket) {
                const infoPC = document.getElementById('maint-update-info-pc');
                const infoKategori = document.getElementById('maint-update-info-kategori');
                const infoJudul = document.getElementById('maint-update-info-judul');
                const infoDeskripsi = document.getElementById('maint-update-info-deskripsi');
                if (infoPC) infoPC.innerText = ticket.pc_kode || 'PC';
                if (infoKategori) infoKategori.innerText = ticket.kategori || 'GENERAL';
                if (infoJudul) infoJudul.innerText = ticket.judul || '-';
                if (infoDeskripsi) infoDeskripsi.innerText = ticket.deskripsi || 'Tidak ada deskripsi tambahan.';
            }

            const statusSelect = document.getElementById('maint-update-status');
            
            if (currentStatus === 'BARU') {
                statusSelect.innerHTML = `
                    <option value="DIPROSES">SEDANG DIPROSES</option>
                    <option value="DITOLAK">DITOLAK / BATAL</option>
                `;
            } else if (currentStatus === 'DIPROSES') {
                statusSelect.innerHTML = `
                    <option value="SELESAI">SELESAI (PC Auto-Aktif)</option>
                    <option value="DITOLAK">DITOLAK / BATAL</option>
                `;
            }

            this.toggleResolutionFields();
            document.getElementById('modal-update-ticket')?.classList.remove('hidden');
        },

        closeUpdateModal() {
            document.getElementById('modal-update-ticket')?.classList.add('hidden');
            document.getElementById('form-update-ticket')?.reset();
        },

        toggleResolutionFields() {
            const status = document.getElementById('maint-update-status').value;
            const wrapper = document.getElementById('maint-resolution-wrapper');
            const label = document.getElementById('maint-label-resolusi');
            const biayaWrapper = document.getElementById('maint-biaya-wrapper');

            if (status === 'SELESAI') {
                wrapper.classList.remove('hidden');
                biayaWrapper.classList.remove('hidden');
                label.innerText = 'Catatan Resolusi / Tindakan Perbaikan *';
                document.getElementById('maint-update-resolusi').setAttribute('required', 'true');
            } else if (status === 'DITOLAK') {
                wrapper.classList.remove('hidden');
                biayaWrapper.classList.add('hidden');
                label.innerText = 'Alasan Penolakan / Pembatalan *';
                document.getElementById('maint-update-resolusi').setAttribute('required', 'true');
            } else {
                wrapper.classList.add('hidden');
                document.getElementById('maint-update-resolusi').removeAttribute('required');
            }
        },

        async submitUpdate(e) {
            e.preventDefault();
            try {
                const ticketId = document.getElementById('maint-update-id').value;
                const status = document.getElementById('maint-update-status').value;
                const resolusi = document.getElementById('maint-update-resolusi').value.trim();
                const rawBiaya = document.getElementById('maint-update-biaya').value;
                const biaya = Utils.parseRupiah(rawBiaya);

                if (status === 'SELESAI' && !resolusi) {
                    Toast.error('Catatan perbaikan (resolusi) wajib diisi jika status Selesai.');
                    return;
                }
                if (biaya < 0 || biaya > 100000000) {
                    Toast.error('Biaya perbaikan harus antara Rp 0 sampai Rp 100.000.000.');
                    return;
                }

                const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}/status`, {
                    method: 'PUT',
                    body: JSON.stringify({ status, resolusi, biaya })
                });

                if (res && res.success) {
                    Toast.success('Status perbaikan tiket berhasil di-update.');
                    this.closeUpdateModal();
                    await this.init();
                }
            } catch (err) {
                Toast.error(err.message || 'Gagal mengubah status perbaikan.');
            }
        },

        async deleteTicket(ticketId) {
            if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
                Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
                return;
            }
            if (!confirm('Apakah Anda yakin ingin menghapus tiket perawatan ini?')) return;
            try {
                const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}`, {
                    method: 'DELETE'
                });

                if (res && res.success) {
                    Toast.success(res.message || 'Tiket perawatan berhasil dihapus.');
                    await this.init();
                }
            } catch (err) {
                Toast.error(err.message || 'Gagal menghapus tiket perawatan.');
            }
        }
    };
})();
