(function () {
    const ns = window.__TM_ShiftCoreParts = window.__TM_ShiftCoreParts || {};

    ns.forceClose = {
    async showAdminForceCloseModal() {
        if (!this.activeShift) {
            Toast.info('Tidak ada shift kasir yang sedang aktif');
            return;
        }

        const shift = this.activeShift;
        const startTime = shift.waktu_mulai 
            ? this.formatTime(shift.waktu_mulai)
            : '-';

        const modalHtml = `
            <div class="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
                <div class="px-6 py-5 border-b border-[#2a2a2a] flex items-center justify-between">
                    <div>
                        <h3 class="text-sm lg:max-xl:text-base xl:text-lg font-bold text-red-400 flex items-center gap-2">
                            <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                            Force Close Shift (Admin)
                        </h3>
                        <p class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-400 mt-1">Tutup paksa shift kasir darurat / berhalangan</p>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-white transition-colors">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>
                <div class="px-6 py-5 space-y-4 text-xs lg:max-xl:text-xs xl:text-sm">
                    <div class="p-3.5 rounded-lg bg-neutral-900/80 border border-[#222] space-y-2">
                        <div class="flex justify-between">
                            <span class="text-neutral-500">Kasir:</span>
                            <span class="text-neutral-200 font-bold">${Utils.escapeHtml(shift.kasir_nama || 'Kasir')}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-neutral-500">Mulai Shift:</span>
                            <span class="text-neutral-200 font-mono">${startTime}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-neutral-500">Modal Awal:</span>
                            <span class="text-neutral-200 font-mono">${Utils.formatRupiah(shift.modal_awal || 0)}</span>
                        </div>
                    </div>

                    <div>
                        <label for="admin-fc-alasan" class="text-xs lg:max-xl:text-xs xl:text-sm font-bold text-neutral-300 uppercase tracking-wider block mb-2">
                            Alasan Penutupan Paksa <span class="text-neutral-500 text-[10px] font-normal lowercase">(opsional)</span>
                        </label>
                        <textarea id="admin-fc-alasan" rows="3" 
                            class="w-full px-3.5 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] focus:border-red-500/70 rounded-lg text-neutral-200 text-xs lg:max-xl:text-xs xl:text-sm focus:outline-none transition-colors"
                            placeholder="Contoh: Kasir pulang mendadak sakit, kasir lupa tutup shift, dll (opsional)"></textarea>
                        <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 mt-1">Alasan opsional, akan dicatat dalam audit trail keamanan jika diisi.</p>
                    </div>
                </div>
                <div class="px-6 py-4 border-t border-[#2a2a2a] flex justify-end gap-2 bg-[#0c0c0c]">
                    <button  data-on-click="Modal.closeModal" 
                        class="px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] hover:bg-[#222] text-neutral-400 text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-lg transition-colors">Batal</button>
                    <button  data-on-click="Shift.submitForceClose" data-on-click-args='${JSON.stringify([shift.id]).split("'").join("&#39;")}' 
                        class="px-5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                        Tutup Paksa Shift
                    </button>
                </div>
            </div>
        `;
        Modal.show(modalHtml);
    },

    async submitForceClose(shiftId) {
        const alasan = document.getElementById('admin-fc-alasan')?.value?.trim() || '';
        if (alasan.length > 255) {
            Toast.error('Alasan force-close maksimal 255 karakter');
            return;
        }

        try {
            const res = await API.shift.forceClose({ shift_id: shiftId, alasan: alasan });
            if (!res || !res.success) throw new Error(res?.error || 'Gagal menutup paksa shift');
            
            Modal.closeModal();
            Toast.success('Shift berhasil ditutup paksa oleh Admin');
            this.activeShift = null;
            this.updateSidebarInfo();
            if (typeof Dashboard !== 'undefined' && Dashboard.load) Dashboard.load();
        } catch (err) {
            Toast.error(err.message || 'Gagal force close shift');
        }
    },
    };
})();
