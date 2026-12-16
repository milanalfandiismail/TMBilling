// app/static/js/kasir/components/modal_tambah/submit.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.submit = {
    async submit() {
        const selections = [];
        let totalMenit = 0;
        let totalHargaPerPc = 0;
        
        let hasInvalidQty = false;
        document.querySelectorAll('input[type="checkbox"][id^="chk-paket-"]:checked').forEach(chk => {
            const paketId = parseInt(chk.value);
            const qtyInput = document.getElementById(`qty-paket-${paketId}`);
            let qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;
            if (qty < 1 || qty > 100) {
                hasInvalidQty = true;
            }
            selections.push({ paket_id: paketId, qty: Math.max(1, Math.min(100, qty)) });
            
            const paket = (this._currentPaketList || []).find(p => p.id === paketId);
            if (paket) {
                totalMenit += (paket.durasi || paket.durasi_menit || 0) * qty;
                totalHargaPerPc += (paket.harga || 0) * qty;
            }
        });

        if (hasInvalidQty) {
            return Toast.error('Kuantitas paket harus antara 1 sampai 100');
        }

        if (selections.length === 0) return Toast.error('Pilih minimal satu paket terlebih dahulu');

        const metodePembayaran = document.getElementById('tambah-metode-pembayaran')?.value || 'Tunai';

        if (this.isBatch) {
            // Batch Mode Submit
            const sesiIds = this.pcList.map(p => p.sesi_detail.id);
            const pcKodes = this.pcList.map(p => p.kode);
            const totalTagihan = totalHargaPerPc * sesiIds.length;

            const dataLines = [
                { label: 'Target', value: `${sesiIds.length} Sesi Aktif (${pcKodes.slice(0, 4).join(', ')}${pcKodes.length > 4 ? '...' : ''})` },
                { separator: true },
                { label: 'Paket Tambahan', value: '' }
            ];

            selections.forEach(sel => {
                const paket = (this._currentPaketList || []).find(p => p.id === sel.paket_id);
                if (paket) {
                    dataLines.push({
                        label: `- ${paket.nama} ${sel.qty > 1 ? 'x' + sel.qty : ''}`,
                        value: `@ ${Utils.formatRupiah((paket.harga || 0) * sel.qty)}`
                    });
                }
            });

            dataLines.push(
                { separator: true },
                { label: 'Tambahan Durasi', value: `+${Utils.formatDurasiFriendly(totalMenit)} per PC` },
                { label: 'Total Tagihan', value: Utils.formatRupiah(totalTagihan), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            );

            const requestId = Utils.requestId();
            ModalConfirmTambah.open({
                title: `Konfirmasi Tambah Waktu ${sesiIds.length} Sesi Bersama`,
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        const res = await API.sesi.tambahWaktuBatch(sesiIds, { selections: selections }, 1, metodePembayaran, requestId);
                        if (res.success) {
                            Toast.success(`🟢 Berhasil menambah waktu pada ${res.total_success} sesi!`);
                            Modal.closeModal();
                            if (window.DashboardSelection) {
                                window.DashboardSelection.clearSelection();
                            }
                            if (typeof Dashboard !== 'undefined') Dashboard.load();
                        } else {
                            Toast.error('Gagal menambah waktu ke beberapa sesi');
                            return false;
                        }
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        } else {
            // Single Mode Submit
            try {
                const sesi = this._sesiInfo || (await API.sesi.detail(this.sesiId));
                
                let sisaSekarang = 0;
                if (sesi) {
                    if (typeof sesi.sisa_waktu === 'number') sisaSekarang = sesi.sisa_waktu;
                    else if (typeof sesi.sisa_menit === 'number') sisaSekarang = sesi.sisa_menit;
                    else if (typeof sesi.waktu_tersimpan === 'number') sisaSekarang = sesi.waktu_tersimpan;
                    else if (typeof sesi.durasi_beli_menit === 'number') sisaSekarang = sesi.durasi_beli_menit;
                }
                if (sisaSekarang === 0 && typeof Dashboard !== 'undefined' && Dashboard.lastData?.pc_list) {
                    const matchedPc = Dashboard.lastData.pc_list.find(p => 
                        (p.sesi_detail && (p.sesi_detail.id == this.sesiId || p.sesi_detail.sesi_id == this.sesiId)) || 
                        p.sesi_id == this.sesiId ||
                        (sesi?.pc_kode && sesi.pc_kode !== '-' && p.kode === sesi.pc_kode)
                    );
                    if (matchedPc && matchedPc.sesi_detail) {
                        sisaSekarang = matchedPc.sesi_detail.sisa_menit ?? matchedPc.sesi_detail.sisa_waktu ?? 0;
                    }
                }
                let totalSetelah = sisaSekarang + totalMenit;

                const isMember = sesi.tipe === 'member' || !!sesi.member_id;
                let targetName = isMember ? `Member: ${sesi.member_nama || sesi.username || '-'}` : `Guest: ${sesi.guest_nama || 'Guest'}`;
                let pcName = sesi.pc_kode || '-';

                const dataLines = [
                    { label: 'Target', value: `${pcName} (${targetName})` },
                    { separator: true },
                    { label: 'Paket Terpilih', value: '' }
                ];

                selections.forEach(sel => {
                    const paket = (this._currentPaketList || []).find(p => p.id === sel.paket_id);
                    if (paket) {
                        dataLines.push({
                            label: `- ${paket.nama} ${sel.qty > 1 ? 'x' + sel.qty : ''}`,
                            value: Utils.formatRupiah((paket.harga || 0) * sel.qty)
                        });
                    }
                });

                dataLines.push(
                    { separator: true },
                    { label: 'Total Waktu Saat Ini', value: Utils.formatDurasiFriendly(sisaSekarang) },
                    { label: 'Total Tambahan Waktu', value: Utils.formatDurasiFriendly(totalMenit) },
                    { label: 'Total Setelah Ditambah', value: Utils.formatDurasiFriendly(totalSetelah), highlight: true },
                    { separator: true },
                    { label: 'Total Harga', value: Utils.formatRupiah(totalHargaPerPc), highlight: true },
                    { label: 'Pembayaran', value: metodePembayaran, highlight: true }
                );

                const requestId = Utils.requestId();
                ModalConfirmTambah.open({
                    title: "Konfirmasi Tambah Waktu Sesi",
                    dataLines: dataLines,
                    onConfirm: async () => {
                        try {
                            await API.sesi.tambahWaktu(this.sesiId, { selections: selections }, 1, metodePembayaran, requestId);
                            Toast.success('Waktu berhasil ditambahkan');
                            Modal.closeModal();
                            if (typeof Dashboard !== 'undefined') Dashboard.load();
                        } catch (err) {
                            Toast.error(err.message);
                            return false;
                        }
                    }
                });
            } catch (err) {
                Toast.error('Gagal memuat info sesi: ' + err.message);
            }
        }
    },
    };
})();
