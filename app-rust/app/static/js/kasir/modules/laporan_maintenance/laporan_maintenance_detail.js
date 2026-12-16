// app/static/js/kasir/modules/laporan_maintenance/index.js
(function () {
    window.__TM_LaporanMaintenanceParts = window.__TM_LaporanMaintenanceParts || {};
    window.__TM_LaporanMaintenanceParts.detail = {
    openDetailModal(ticketId, index) {
        let ticket = null;
        if (ticketId && this.currentTickets && this.currentTickets.length > 0) {
            ticket = this.currentTickets.find(item => String(item.id) === String(ticketId));
        }
        if (!ticket && typeof index === 'number' && this.currentTickets && this.currentTickets[index]) {
            ticket = this.currentTickets[index];
        }
        if (!ticket) {
            if (window.Toast) Toast.error('Data tiket perbaikan tidak ditemukan');
            return;
        }

        const formatRupiah = (num) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num || 0);

        const elPc = document.getElementById('maint-report-detail-pc');
        const elKategori = document.getElementById('maint-report-detail-kategori');
        const elPrioritas = document.getElementById('maint-report-detail-prioritas');
        const elBiaya = document.getElementById('maint-report-detail-biaya');
        const elWaktuLapor = document.getElementById('maint-report-detail-waktu-lapor');
        const elWaktuSelesai = document.getElementById('maint-report-detail-waktu-selesai');
        const elReporter = document.getElementById('maint-report-detail-reporter');
        const elResolvedBy = document.getElementById('maint-report-detail-resolved-by');
        const elJudul = document.getElementById('maint-report-detail-judul');
        const elDeskripsi = document.getElementById('maint-report-detail-deskripsi');
        const elResolusi = document.getElementById('maint-report-detail-resolusi');

        if (elPc) elPc.innerText = ticket.pc_kode || 'PC';
        if (elKategori) elKategori.innerText = ticket.kategori || 'HARDWARE';
        if (elPrioritas) elPrioritas.innerText = ticket.prioritas || 'SEDANG';
        if (elBiaya) elBiaya.innerText = formatRupiah(ticket.biaya);
        if (elWaktuLapor) elWaktuLapor.innerText = ticket.created_at || '-';
        if (elWaktuSelesai) elWaktuSelesai.innerText = ticket.resolved_at || '-';
        if (elReporter) elReporter.innerText = ticket.reporter || '-';
        if (elResolvedBy) elResolvedBy.innerText = ticket.resolved_by || 'Staf IT';
        if (elJudul) elJudul.innerText = ticket.judul || '-';

        if (elDeskripsi) {
            if (ticket.deskripsi && ticket.deskripsi.trim() !== '') {
                elDeskripsi.innerHTML = this.escapeHtml(ticket.deskripsi);
                elDeskripsi.classList.remove('italic', 'text-neutral-500');
                elDeskripsi.classList.add('text-neutral-300');
            } else {
                elDeskripsi.innerHTML = '<span class="italic text-neutral-500">Tidak ada deskripsi keluhan tambahan.</span>';
            }
        }

        if (elResolusi) {
            if (ticket.resolusi && ticket.resolusi.trim() !== '') {
                elResolusi.innerHTML = this.escapeHtml(ticket.resolusi);
                elResolusi.classList.remove('italic', 'text-neutral-500');
                elResolusi.classList.add('text-emerald-300/90');
            } else {
                elResolusi.innerHTML = '<span class="italic text-neutral-500">Tidak ada catatan resolusi perbaikan.</span>';
            }
        }

        const modal = document.getElementById('modal-maint-report-detail');
        if (modal) {
            modal.classList.remove('hidden');
        }
    },
    closeDetailModal() {
        const modal = document.getElementById('modal-maint-report-detail');
        if (modal) {
            modal.classList.add('hidden');
        }
    },
    };
})();
