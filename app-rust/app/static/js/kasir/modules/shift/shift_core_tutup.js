(function () {
    const ns = window.__TM_ShiftCoreParts = window.__TM_ShiftCoreParts || {};

    ns.tutup = {
    showTutupShiftModal() {
        if (!this.activeShift) {
            Toast.error('Tidak ada shift aktif');
            return;
        }

        // HITUNG BUTA — angka pendapatan seharusnya TIDAK ditampilkan
        const modalHtml = `
            <div class="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
                <div class="px-6 py-5 border-b border-[#2a2a2a]">
                    <div class="flex items-center gap-3 mb-1">
                        <div class="w-8 h-8 rounded-lg bg-amber-900/30 border border-amber-800/40 flex items-center justify-center">
                            <span class="text-amber-400 text-sm font-bold">!</span>
                        </div>
                        <div>
                            <h3 class="text-sm lg:max-xl:text-base xl:text-lg font-bold text-neutral-100">Akhiri Shift Kasir</h3>
                            <p class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500">Hitungan buta: hitung uang fisik dengan jujur</p>
                        </div>
                    </div>
                </div>
                <div class="px-6 py-5 space-y-4">
                    <!-- Blind Count Info -->
                    <div class="p-3 rounded-lg bg-amber-900/10 border border-amber-800/20">
                        <p class="text-xs lg:max-xl:text-xs xl:text-sm text-amber-400 font-bold uppercase tracking-wider flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m0 0v2m0-2h2m-2 0H10m9.364-7.364A9 9 0 115.636 5.636a9 9 0 0112.728 0z"/>
                            </svg>
                            Hitung Buta Aktif
                        </p>
                        <p class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-400 mt-1">Angka pendapatan disembunyikan. Hitung uang fisik di laci dan masukkan jumlahnya.</p>
                    </div>

                    <!-- Shift Info (safe to show — waktu & modal awal saja) -->
                    <div class="bg-[#0a0a0a] border border-[#1c1c1c] rounded-lg p-3 text-xs lg:max-xl:text-xs xl:text-sm space-y-1">
                        <div class="flex justify-between">
                            <span class="text-neutral-500">Waktu Mulai</span>
                            <span class="text-neutral-300 font-mono">${this.formatTime(this.activeShift.waktu_mulai)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-neutral-500">Modal Awal</span>
                            <span class="text-neutral-300 font-mono">${Utils.formatRupiah(this.activeShift.modal_awal || 0)}</span>
                        </div>
                        <div class="border-t border-[#1c1c1c] pt-1 mt-1 flex justify-between">
                            <span class="text-neutral-500">Pendapatan Seharusnya</span>
                            <span class="text-neutral-600 font-mono italic">— (disembunyikan)</span>
                        </div>
                    </div>

                    <div>
                        <label for="uang-fisik-input" class="text-xs lg:max-xl:text-xs xl:text-sm font-bold text-neutral-400 uppercase tracking-wider block mb-2">Uang Tunai Fisik di Laci (Rp)</label>
                        <div class="relative">
                            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-sm lg:max-xl:text-sm xl:text-base">Rp</span>
                            <input type="text" 
                                class="w-full pl-10 pr-4 py-3 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-neutral-200 text-sm lg:max-xl:text-sm xl:text-base font-mono focus:border-neutral-500 transition-colors"
                                
                        </div>
                        <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-normal font-sans">
                            Hitung <span class="text-amber-400 font-bold">uang tunai (cash) saja</span> — QRIS &amp; transfer digital tidak masuk laci.
                        </p>
                    </div>

                    <div>
                        <label for="catatan-shift-input" class="text-xs lg:max-xl:text-xs xl:text-sm font-bold text-neutral-400 uppercase tracking-wider block mb-2">Catatan Akhiri Shift (Opsional)</label>
                        <textarea id="catatan-shift-input" rows="2" maxlength="255"
                            class="w-full px-3 py-2 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-neutral-200 text-xs lg:max-xl:text-xs xl:text-sm focus:border-neutral-500 transition-colors resize-none"
                            placeholder="Contoh: Selisih Rp2.000 karena pembulatan / titipan modal kasir selanjutnya"></textarea>
                        <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 mt-1 font-normal">Maksimal 255 karakter</p>
                    </div>
                </div>
                <div class="px-6 py-4 border-t border-[#2a2a2a] flex justify-end gap-2">
                    <button  data-on-click="Modal.closeModal" 
                        class="px-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] hover:bg-[#222] text-neutral-400 text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-lg transition-colors">Batal</button>
                    <button  data-on-click="Shift.submitTutupShift" 
                        class="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-lg transition-colors">Akhiri Shift</button>
                </div>
            </div>
        `;
        Modal.show(modalHtml);

        // Auto-focus input uang fisik
        setTimeout(() => {
            const input = document.getElementById('uang-fisik-input');
            
        }, 200);
    },

    async submitTutupShift() {
        const uangFisik = Utils.parseRupiah(document.getElementById('uang-fisik-input')?.value || '0');
        const catatan = document.getElementById('catatan-shift-input')?.value?.trim() || '';
        if (uangFisik < 0 || uangFisik > 100000000) {
            Toast.error('Uang fisik harus antara Rp0 s/d Rp100.000.000');
            return;
        }
        if (catatan.length > 255) {
            Toast.error('Catatan shift maksimal 255 karakter');
            return;
        }
        if (uangFisik === 0) {
            const confirmed = await new Promise(resolve => {
                Modal.confirm(
                    '<div class="text-center"><p class="text-sm text-neutral-400 font-bold">Yakin uang fisik Rp 0?</p><p class="text-xs text-neutral-500 mt-1">Pastikan kamu sudah menghitung semua uang di laci.</p></div>',
                    () => resolve(true),
                    () => resolve(false)
                );
            });
            if (!confirmed) return;
        }

        try {
            const data = await API.shift.end({ uang_fisik: uangFisik, catatan: catatan });
            if (!data || !data.success) throw new Error(data?.error || 'Gagal tutup shift');

            const r = data.result;

            // Tampilkan hasil (sekarang baru boleh liat)
            this.showHasilShift(r);
            this.activeShift = null;
            this.updateSidebarInfo();

            // Refresh dashboard
            if (typeof Dashboard !== 'undefined' && Dashboard.load) Dashboard.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },
    };
})();
