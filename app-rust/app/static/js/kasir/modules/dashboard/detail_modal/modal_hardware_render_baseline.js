(function () {
    const parts = window.__DashboardModalHardwareRenderParts = window.__DashboardModalHardwareRenderParts || {};

    parts.registerBaselineFromModal = function (pcId, pcKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const targetKode = (pcKode || '').startsWith('PC') ? pcKode : `PC ${pcKode}`;
        
        const confirmOverlayId = 'hw-baseline-confirm-overlay';
        const existing = document.getElementById(confirmOverlayId);
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = confirmOverlayId;
        overlay.className = 'fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4';
        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        overlay.innerHTML = `
            <div class="bg-[#0e0e0e] border border-[#262626] rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg bg-amber-950/60 border border-amber-800/60 flex items-center justify-center text-lg shrink-0">
                        ⚠️
                    </div>
                    <div>
                        <h3 class="text-xs lg:text-sm font-bold text-neutral-100 uppercase tracking-wider font-mono">Perbarui Baseline Hardware</h3>
                        <p class="text-xs text-amber-400 font-mono font-bold">${targetKode}</p>
                    </div>
                </div>
                <div class="p-3.5 bg-[#141414] border border-[#222] rounded-lg">
                    <p class="text-xs text-neutral-300 leading-relaxed font-sans">
                        ⚠️ Gunakan tombol ini <b>HANYA</b> jika Anda (Owner/Admin) baru saja melakukan upgrade atau penggantian komponen fisik secara resmi pada <b>${targetKode}</b>.
                    </p>
                </div>
                <div class="flex gap-3 justify-end pt-1">
                    <button id="btn-hw-baseline-cancel" class="px-4 py-2 bg-[#1a1a1a] hover:bg-[#252525] border border-[#2a2a2a] text-neutral-300 text-xs font-bold rounded-lg transition-colors font-mono">
                        Batal
                    </button>
                    <button id="btn-hw-baseline-confirm" class="px-4 py-2 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 font-mono">
                        Ya, Lanjutkan
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const closeOverlay = () => {
            overlay.remove();
        };

        const cancelBtn = document.getElementById('btn-hw-baseline-cancel');
        if (cancelBtn) cancelBtn.onclick = closeOverlay;

        const confirmBtn = document.getElementById('btn-hw-baseline-confirm');
        if (confirmBtn) {
            confirmBtn.onclick = async () => {
                confirmBtn.disabled = true;
                confirmBtn.innerText = 'Memperbarui...';
                try {
                    Toast.info('Memperbarui baseline hardware...');
                    const res = await API.monitor.registerBaseline(pcId);
                    if (res && res.success) {
                        Toast.success(`Baseline hardware ${targetKode} berhasil diperbarui!`);
                        closeOverlay();
                        DashboardDetailModal.loadHardwareData(pcId, pcKode, false);
                    } else {
                        Toast.error((res && res.error) || 'Gagal memperbarui baseline');
                        confirmBtn.disabled = false;
                        confirmBtn.innerText = 'Ya, Lanjutkan';
                    }
                } catch (err) {
                    Toast.error(err.message || 'Gagal memperbarui baseline');
                    confirmBtn.disabled = false;
                    confirmBtn.innerText = 'Ya, Lanjutkan';
                }
            };
        }
    };
})();
