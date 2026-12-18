// app/static/js/kasir/modules/member/add_waktu.js

(function () {
    window.__TM_MemberAddWaktu = {
    async doAddWaktu(memberId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const selections = [];
        let totalMenit = 0;
        let totalHarga = 0;
        let hasInvalidQty = false;
        const paketList = (typeof MemberRefill !== 'undefined' && MemberRefill._currentPaketList && MemberRefill._currentPaketList.length > 0)
            ? MemberRefill._currentPaketList
            : ((typeof Member !== 'undefined' && Member._currentPaketList && Member._currentPaketList.length > 0)
                ? Member._currentPaketList
                : (this._currentPaketList || []));
        
        if (typeof MemberRefill !== 'undefined' && MemberRefill._selections && Object.keys(MemberRefill._selections).length > 0) {
            Object.keys(MemberRefill._selections).forEach(idStr => {
                const paketId = parseInt(idStr);
                const sel = MemberRefill._selections[paketId];
                if (sel && sel.checked) {
                    const qty = sel.qty || 1;
                    if (qty < 1 || qty > 100) {
                        hasInvalidQty = true;
                    }
                    const safeQty = Math.max(1, Math.min(100, qty));
                    selections.push({ paket_id: paketId, qty: safeQty });
                    const paket = (paketList || []).find(p => p.id === paketId);
                    if (paket) {
                        const durasi = (paket.durasi_menit !== undefined ? paket.durasi_menit : (paket.durasi || 0));
                        totalMenit += durasi * safeQty;
                        totalHarga += (paket.harga || 0) * safeQty;
                    }
                }
            });
        } else {
            document.querySelectorAll('input[type="checkbox"][id^="mem-chk-paket-"]:checked').forEach(chk => {
                const paketId = parseInt(chk.value);
                const qtyInput = document.getElementById(`mem-qty-paket-${paketId}`);
                const qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;
                if (qty < 1 || qty > 100) {
                    hasInvalidQty = true;
                }
                const safeQty = Math.max(1, Math.min(100, qty));
                selections.push({ paket_id: paketId, qty: safeQty });
                
                const paket = (paketList || []).find(p => p.id === paketId);
                if (paket) {
                    const durasi = (paket.durasi_menit !== undefined ? paket.durasi_menit : (paket.durasi || 0));
                    totalMenit += durasi * safeQty;
                    totalHarga += (paket.harga || 0) * safeQty;
                }
            });
        }

        if (hasInvalidQty) {
            return Toast.error('Kuantitas paket harus antara 1 sampai 100');
        }

        if (selections.length === 0) return Toast.error('Pilih minimal satu paket terlebih dahulu');

        // ID tetap per niat top-up: retry di modal yang sama tidak menambah saldo dua kali.
        const clientRequestId = Utils.requestId();

        try {
            const memberInfo = await API.member.get(memberId);
            const member = memberInfo.member || memberInfo;
            
            let sisaSekarang = member.waktu_saved || member.waktu_tersimpan || 0;
            let totalSetelah = sisaSekarang + totalMenit;

            const dataLines = [
                { label: 'Member', value: member.username || member.nama || '-' },
                { separator: true },
                { label: 'Paket Terpilih', value: '' }
            ];

            selections.forEach(sel => {
                const paket = (paketList || []).find(p => p.id === sel.paket_id);
                if (paket) {
                    dataLines.push({
                        label: `- ${paket.nama} ${sel.qty > 1 ? 'x' + sel.qty : ''}`,
                        value: Utils.formatRupiah((paket.harga || 0) * sel.qty)
                    });
                }
            });

            const metodePembayaran = document.getElementById('member-refill-metode-pembayaran')?.value || 'Tunai';

            dataLines.push(
                { separator: true },
                { label: 'Total Waktu Saat Ini', value: Utils.formatDurasiFriendly(sisaSekarang) },
                { label: 'Total Tambahan Waktu', value: Utils.formatDurasiFriendly(totalMenit) },
                { label: 'Total Setelah Ditambah', value: Utils.formatDurasiFriendly(totalSetelah), highlight: true },
                { separator: true },
                { label: 'Total Harga', value: Utils.formatRupiah(totalHarga), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            );

            ModalConfirmTambah.open({
                title: "Konfirmasi Isi Waktu Billing",
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        await API.member.tambahWaktu(memberId, { member_id: memberId, selections: selections }, 1, metodePembayaran, clientRequestId);
                        Toast.success('Saldo ditambahkan');
                        Modal.closeModal();
                        if (typeof MemberRefill !== 'undefined' && typeof MemberRefill.reset === 'function') MemberRefill.reset();
                        if (typeof Member !== 'undefined' && typeof Member.load === 'function' && (typeof App === 'undefined' || App.currentTab === 'member')) {
                            Member.load();
                        }
                        if (typeof Dashboard !== 'undefined' && typeof Dashboard.load === 'function' && typeof App !== 'undefined' && App.currentTab === 'dash') {
                            Dashboard.load();
                        }
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        } catch (err) {
            Toast.error('Gagal mengambil info member: ' + err.message);
        }
    },
    };
})();
