// app/static/js/kasir/components/modal_tambah/render_data.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.render = window.__TM_TambahModalParts.render || {};
    Object.assign(window.__TM_TambahModalParts.render, {
        async _renderModalData(sesiId, pcGrup) {
        let paymentMethods = ["Tunai", "QRIS", "Transfer Bank"];
        try {
            const settingsData = await API.settings.getAll();
            if (settingsData && settingsData.success && settingsData.settings.payment_methods) {
                paymentMethods = settingsData.settings.payment_methods.split(',').map(s => s.trim());
            }
        } catch (e) {
            console.error("Gagal memuat metode pembayaran:", e);
        }

            let targetType = 'Guest / Tamu';
            let targetName = 'Guest';
            let pcKode = '-';
            let sisaWaktu = 0;
            let grupName = String(pcGrup || 'reguler').toUpperCase();

            if (this.isBatch) {
                targetType = 'Batch Sesi';
                targetName = `${this.pcList.length} Sesi Aktif`;
                pcKode = this.pcList.map(p => p.kode).join(', ');
                this._sesiInfo = null;
            } else {
                // Load detail sesi aktif
                const sesiResp = await API.sesi.detail(sesiId);
                const sesi = (sesiResp && sesiResp.sesi) ? sesiResp.sesi : (sesiResp && sesiResp.data ? sesiResp.data : sesiResp);
                this._sesiInfo = sesi;

                const isMember = sesi.tipe === 'member' || !!sesi.member_id;
                targetType = isMember ? 'Member' : 'Guest / Tamu';
                targetName = isMember ? (sesi.username || sesi.member_nama || 'Member') : (sesi.guest_nama || 'Guest');
                pcKode = sesi.pc_kode || '-';

                // Hitung sisa waktu secara akurat untuk Member maupun Guest
                if (typeof sesi.sisa_waktu === 'number') sisaWaktu = sesi.sisa_waktu;
                else if (typeof sesi.sisa_menit === 'number') sisaWaktu = sesi.sisa_menit;
                else if (typeof sesi.waktu_tersimpan === 'number') sisaWaktu = sesi.waktu_tersimpan;
                else if (typeof sesi.durasi_beli_menit === 'number') sisaWaktu = sesi.durasi_beli_menit;
                else sisaWaktu = 0;

                // Fallback pencarian realtime jika detail dari endpoint awal bernilai 0
                if (sisaWaktu === 0 && typeof Dashboard !== 'undefined' && Dashboard.lastData?.pc_list) {
                    const matchedPc = Dashboard.lastData.pc_list.find(p => 
                        (p.sesi_detail && (p.sesi_detail.id == sesiId || p.sesi_detail.sesi_id == sesiId)) || 
                        p.sesi_id == sesiId || 
                        (pcKode && pcKode !== '-' && p.kode === pcKode)
                    );
                    if (matchedPc) {
                        if (pcKode === '-') pcKode = matchedPc.kode;
                        if (matchedPc.sesi_detail) {
                            const sd = matchedPc.sesi_detail;
                            sisaWaktu = sd.sisa_menit !== undefined ? sd.sisa_menit : (sd.sisa_waktu !== undefined ? sd.sisa_waktu : 0);
                            if (isMember && (targetName === 'Member' || !targetName)) {
                                targetName = sd.username || sd.member_nama || 'Member';
                            }
                        }
                    }
                }

                // Update info sesi agar submit dan sync konsisten
                sesi.sisa_waktu = sisaWaktu;
                sesi.sisa_menit = sisaWaktu;

                const targetGrupEffective = sesi.grup || pcGrup || 'reguler';
                grupName = String(targetGrupEffective).toUpperCase();
            }

            const data = await API.paket.list({ aktif_only: true });
            const allPaket = Array.isArray(data) ? data : (data.paket || data.paket_list || []);

            let filteredPaket = [];
            const targetGrup = String(pcGrup || 'reguler').toLowerCase();
            filteredPaket = allPaket.filter(p => {
                const pg = String(p.grup || '').toLowerCase();
                if (targetGrup === 'reguler') {
                    return pg === 'reguler' || pg === '';
                }
                return pg === targetGrup;
            });

            

            this._currentPaketList = filteredPaket;

            if (!this._currentPaketList.length) {
                Toast.error('Belum ada paket aktif untuk zona ' + grupName);
                return null;
            }
            return { paymentMethods, grupName, pcKode, targetType, targetName, sisaWaktu };
        }
    });
})();
