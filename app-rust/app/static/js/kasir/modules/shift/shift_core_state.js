(function () {
    const ns = window.__TM_ShiftCoreParts = window.__TM_ShiftCoreParts || {};

    ns.state = {
    async load(isInitial = false) {
        try {
            const data = await API.shift.active();
            const prevShift = this.activeShift;
            const newShift = (data && data.success && data.shift) ? data.shift : null;

            // Cek apakah ada perubahan status shift
            const isChanged = JSON.stringify(prevShift) !== JSON.stringify(newShift);
            this.activeShift = newShift;

            if (isChanged || isInitial) {
                this.updateSidebarInfo();
            }

            // Hanya kasir yang otomatis dipancing modal buka shift saat load awal dan belum ada shift aktif
            const role = (window.App && window.App.user && window.App.user.role) || '';
            if (isInitial && role === 'kasir' && !this.activeShift) {
                this.showBukaShiftModal();
            }
        } catch (err) {
            console.error('[Shift] Error:', err);
        }
    },

    canOperate() {
        const role = (window.App && window.App.user && window.App.user.role) || '';
        if (role === 'kasir' && !this.activeShift) {
            if (window.Toast) {
                Toast.warning('Harap buka shift kasir terlebih dahulu untuk melayani operasional.');
            }
            this.showBukaShiftModal();
            return false;
        }
        return true;
    },

    // Cek di awal load apakah kasir perlu buka shift
    checkStartOfDay() {
        this.updateSidebarInfo();
    },

    updateSidebarInfo() {
        const el = document.getElementById('shift-info');
        if (!el) return;

        const role = (window.App && window.App.user && window.App.user.role) || '';

        // Tampilan untuk Admin
        if (role === 'admin') {
            if (this.activeShift) {
                const startTime = this.formatTimeOnly(this.activeShift.waktu_mulai);
                // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                el.innerHTML = `
                    <div class="px-2.5 py-2 rounded-lg bg-neutral-900/90 border border-[#222] text-xs">
                        <div class="flex items-center justify-between mb-1.5">
                            <div class="flex items-center gap-1.5 min-w-0">
                                <span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
                                <span class="text-neutral-200 font-semibold truncate text-[11px]">${Utils.escapeHtml(this.activeShift.kasir_nama || 'Kasir')}</span>
                            </div>
                            <span class="text-[10px] font-mono text-neutral-400">${startTime}</span>
                        </div>
                        <button  data-on-click="Shift.showAdminForceCloseModal" class="w-full py-1.5 px-2 bg-[#161616] hover:bg-[#202020] text-amber-400 hover:text-amber-300 font-bold text-[10px] rounded border border-neutral-700/60 flex items-center justify-center gap-1 transition-colors">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                            Kelola / Force Close
                        </button>
                    </div>
                `;
            } else {
                el.innerHTML = `
                    <div class="px-2.5 py-1.5 rounded-lg bg-neutral-900/50 border border-[#1c1c1c] text-[10px] text-neutral-500 text-center flex items-center justify-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>
                        Tidak Ada Shift Kasir Aktif
                    </div>
                `;
            }
            return;
        }

        // Tampilan untuk Kasir
        if (this.activeShift) {
            const startTime = this.formatTimeOnly(this.activeShift.waktu_mulai);
            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            el.innerHTML = `
                <div class="px-2.5 py-2 rounded-lg bg-emerald-950/20 border border-emerald-800/30 text-xs">
                    <div class="flex items-center justify-between mb-1">
                        <div class="flex items-center gap-1.5">
                            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                            <span class="text-emerald-400 font-bold text-[11px]">Shift Aktif</span>
                        </div>
                        <span class="text-[10px] font-mono text-neutral-400">${startTime}</span>
                    </div>
                    <div class="text-[11px] text-neutral-400 font-mono mb-2">Modal: ${Utils.formatRupiah(this.activeShift.modal_awal || 0)}</div>
                    <button  data-on-click="Shift.showTutupShiftModal" class="w-full py-1.5 px-2 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 hover:text-white font-bold text-[10px] rounded border border-[#262626] transition-colors flex items-center justify-center gap-1">
                        <svg class="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
                        Akhiri Shift
                    </button>
                </div>
            `;
        } else {
            el.innerHTML = `
                <div class="px-2.5 py-2 rounded-lg bg-amber-950/20 border border-amber-800/30 text-xs">
                    <div class="flex items-center gap-1.5 mb-1.5">
                        <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                        <span class="text-amber-400 font-bold text-[11px]">Belum Buka Shift</span>
                    </div>
                    <button  data-on-click="Shift.showBukaShiftModal" class="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] rounded transition-colors flex items-center justify-center gap-1 shadow-sm">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                        Buka Shift Kasir
                    </button>
                </div>
            `;
        }
    },
    };
})();
