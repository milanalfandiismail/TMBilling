// app/static/js/kasir/components/modal_buka/submit.js

(function () {
    window.__TM_BukaModalParts = window.__TM_BukaModalParts || {};
    window.__TM_BukaModalParts.submit = {
    async submit() {
        let paketId = this._selectedPaketId || document.getElementById('buka-paket')?.value;
        if (!paketId) return Toast.error('Pilih paket terlebih dahulu');

        const inputGuest = document.getElementById('buka-guest');
        const namaGuest = (inputGuest ? inputGuest.value.trim() : '') || (this.isBatch ? 'Squad' : ('Guest' + String(Math.floor(Math.random() * 9000) + 1000)));

        const paket = (this._currentPaketList || []).find(p => p.id === parseInt(paketId));
        if (!paket) return Toast.error('Paket tidak valid');

        const metodePembayaran = document.getElementById('buka-metode-pembayaran')?.value || 'Tunai';

        if (this.isBatch) {
            // Batch Mode Submit
            const pcKodes = this.pcList.map(p => p.kode);
            const pricePerPc = paket.harga || 0;
            const totalPrice = pricePerPc * pcKodes.length;

            const dataLines = [
                { label: 'Target PC', value: `${pcKodes.length} Unit (${pcKodes.slice(0, 4).join(', ')}${pcKodes.length > 4 ? '...' : ''})` },
                { label: 'Prefix Tamu', value: namaGuest },
                { separator: true },
                { label: 'Paket Terpilih', value: '' },
                { label: `- ${paket.nama}`, value: `@ ${Utils.formatRupiah(pricePerPc)}` },
                { separator: true },
                { label: 'Total Durasi', value: Utils.formatDurasiFriendly(paket.durasi || paket.durasi_menit || 0), highlight: true },
                { label: 'Total Tagihan', value: Utils.formatRupiah(totalPrice), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            ];

            ModalConfirmTambah.open({
                title: `Konfirmasi Buka ${pcKodes.length} Sesi Bersama`,
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        const res = await API.sesi.bukaGuestBatch(pcKodes, parseInt(paketId), namaGuest, metodePembayaran);
                        const gagal = res.errors || [];
                        if (gagal.length) {
                            const daftar = gagal.map(e => e.pc_kode + ': ' + e.error).join('; ');
                            Toast.error('Sebagian sesi gagal dibuka — ' + daftar);
                            if (res.total_success > 0 && typeof Dashboard !== 'undefined') Dashboard.load();
                            return false;
                        }
                        Toast.success('Berhasil membuka ' + res.total_success + ' sesi bersama!');
                        Modal.closeModal();
                        if (window.DashboardSelection) {
                            window.DashboardSelection.clearSelection();
                        }
                        if (typeof Dashboard !== 'undefined') Dashboard.load();
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        } else {
            // Single Mode Submit
            const dataLines = [
                { label: 'Target PC', value: this.pcKode },
                { label: 'Nama Guest', value: namaGuest },
                { separator: true },
                { label: 'Paket Terpilih', value: '' },
                { label: `- ${paket.nama}`, value: Utils.formatRupiah(paket.harga || 0) },
                { separator: true },
                { label: 'Total Durasi', value: Utils.formatDurasiFriendly(paket.durasi || paket.durasi_menit || 0), highlight: true },
                { label: 'Total Harga', value: Utils.formatRupiah(paket.harga || 0), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            ];

            ModalConfirmTambah.open({
                title: "Konfirmasi Buka Sesi",
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        await API.sesi.bukaGuest(this.pcKode, paketId, namaGuest, metodePembayaran);
                        Toast.success('Sesi guest dibuka di PC ' + this.pcKode);
                        Modal.closeModal();
                        if (typeof Dashboard !== 'undefined') Dashboard.load();
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        }
    }
    };
})();
