(function () {
    'use strict';
    window.__TM_DashboardSelectionBatch = {
    openBatchBukaModal() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const selectedPcs = this.getSelectedPcs();
        const kosongPcs = selectedPcs.filter(p => p.status === 'kosong');
        if (kosongPcs.length === 0) {
            return Toast.error('Tidak ada PC kosong yang terpilih');
        }
        if (typeof BukaModal !== 'undefined' && typeof BukaModal.openBatch === 'function') {
            BukaModal.openBatch(kosongPcs);
        }
    },

    openBatchTambahModal() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const selectedPcs = this.getSelectedPcs();
        const aktifPcs = selectedPcs.filter(p => p.status === 'terpakai' && p.sesi_detail && p.sesi_detail.tipe !== 'admin');
        if (aktifPcs.length === 0) {
            return Toast.error('Tidak ada sesi bermain aktif yang terpilih');
        }
        if (typeof TambahModal !== 'undefined' && typeof TambahModal.openBatch === 'function') {
            TambahModal.openBatch(aktifPcs);
        }
    },

    async wolBatchAction() {
        const selectedPcs = this.getSelectedPcs();
        const macPcs = selectedPcs.filter(p => !!p.mac_address);
        if (macPcs.length === 0) {
            return Toast.error('Tidak ada PC dengan MAC Address yang terpilih');
        }

        try {
            const pcIds = macPcs.map(p => p.id);
            const result = await API.pc.wol(pcIds);
            const ok = result.result?.success || [];
            const errs = result.result?.errors || [];
            if (ok.length > 0) {
                Toast.success(`🟢 Magic Packet dikirim ke ${ok.length} PC (<strong>${Utils.escapeHtml(ok.join(', '))}</strong>)`);
            }
            if (errs.length > 0) {
                Toast.error(errs.map(e => Utils.escapeHtml(e.error)).join('<br>'));
            }
        } catch (err) {
            Toast.error(err.message);
        }
    },

    tutupSesiBatchConfirm() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const selectedPcs = this.getSelectedPcs();
        const aktifPcs = selectedPcs.filter(p => p.status === 'terpakai' && p.sesi_detail && p.sesi_detail.tipe !== 'admin');
        if (aktifPcs.length === 0) return Toast.error('Tidak ada sesi aktif terpilih');

        const sesiIds = aktifPcs.map(p => p.sesi_detail.id);

        Modal.confirm(`
            <div class="space-y-3 min-w-0">
                <p class="text-xs lg:text-sm text-neutral-200 font-bold uppercase tracking-wider">Tutup ${sesiIds.length} Sesi Billing?</p>
                <div class="bg-[#161616] border border-[#262626] rounded-xl p-3 max-h-36 overflow-y-auto scrollbar-thin">
                    <div class="text-[10px] text-neutral-500 uppercase font-bold tracking-wider mb-1.5">Target PC (${aktifPcs.length} Unit):</div>
                    <div class="flex flex-wrap gap-1.5">
                        ${aktifPcs.map(p => `<span class="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#222] border border-[#333] text-indigo-300">${Utils.escapeHtml(p.kode)}</span>`).join('')}
                    </div>
                </div>
                <p class="text-[11px] lg:text-xs text-neutral-400">Semua sesi transaksi di atas akan dihentikan secara bersamaan.</p>
            </div>
        `, async () => {
            try {
                const res = await API.sesi.tutupBatch(sesiIds);
                if (res.success) {
                    Toast.success(`${res.total_success} sesi berhasil ditutup`);
                    window.DashboardSelection.clearSelection();
                    if (typeof Dashboard !== 'undefined') Dashboard.load();
                } else {
                    Toast.error('Gagal menutup beberapa sesi');
                }
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    remoteBatchConfirm(action) {
        const selectedPcs = this.getSelectedPcs();
        const onlinePcs = selectedPcs.filter(p => p.status_koneksi === 'online');
        if (onlinePcs.length === 0) return Toast.error('Tidak ada PC online terpilih');

        const pcIds = onlinePcs.map(p => p.id);
        const actionLabel = action === 'shutdown' ? 'Shutdown (Matikan)' : 'Restart (Mulai Ulang)';

        Modal.confirm(`
            <div class="space-y-3 min-w-0">
                <p class="text-xs lg:text-sm text-neutral-200 font-bold uppercase tracking-wider">${actionLabel} ${pcIds.length} Unit PC?</p>
                <div class="bg-[#161616] border border-[#262626] rounded-xl p-3 max-h-36 overflow-y-auto scrollbar-thin">
                    <div class="text-[10px] text-neutral-500 uppercase font-bold tracking-wider mb-1.5">Target PC (${onlinePcs.length} Unit):</div>
                    <div class="flex flex-wrap gap-1.5">
                        ${onlinePcs.map(p => `<span class="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#222] border border-[#333] text-indigo-300">${Utils.escapeHtml(p.kode)}</span>`).join('')}
                    </div>
                </div>
                <p class="text-[11px] lg:text-xs text-red-400 font-bold">⚠️ Perhatian: PC akan langsung mati/restart secara paksa. Semua pekerjaan yang belum disimpan di PC client akan hilang.</p>
            </div>
        `, async () => {
            try {
                const res = await API.monitor.remoteBatch(pcIds, action);
                if (res.success) {
                    Toast.success(`Perintah ${action === 'shutdown' ? 'Shutdown' : 'Restart'} berhasil dikirim ke ${res.total_success} PC!`);
                    window.DashboardSelection.clearSelection();
                } else {
                    Toast.error('Gagal mengirim perintah remote ke beberapa PC');
                }
            } catch (err) {
                Toast.error(err.message || 'Gagal mengirim perintah remote');
            }
        });
    }
    };
})();
