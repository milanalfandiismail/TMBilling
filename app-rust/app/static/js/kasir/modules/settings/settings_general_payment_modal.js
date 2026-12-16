// app/static/js/kasir/modules/settings/settings_general_payment_modal.js
(function () {
    window.__TM_SettingsGeneralParts = window.__TM_SettingsGeneralParts || {};
    window.__TM_SettingsGeneralParts.payment_modal = {
    confirmRemovePaymentMethod(index) {
        if (!this.currentPaymentMethods || !this.currentPaymentMethods[index]) return;

        const target = this.currentPaymentMethods[index];
        if (target.toLowerCase() === 'tunai') {
            Toast.error('Metode Tunai adalah metode dasar dan tidak dapat dihapus');
            return;
        }

        const icon = target.toLowerCase().includes('qris') ? 'fa-qrcode text-amber-400' :
                     target.toLowerCase().includes('bank') ? 'fa-building-columns text-blue-400' :
                     'fa-wallet text-indigo-400';

        const modalHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-5 max-w-md w-[calc(100%-2rem)] mx-auto shadow-2xl flex flex-col space-y-4">
                <!-- Header -->
                <div class="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-triangle-exclamation text-red-400 text-sm"></i>
                        </div>
                        <h3 class="text-xs sm:text-sm font-bold text-neutral-200 uppercase tracking-wider">
                            Konfirmasi Hapus Metode
                        </h3>
                    </div>
                    <button type="button"  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-neutral-300 text-lg leading-none transition-colors">&times;</button>
                </div>

                <!-- Body / Target Method Badge -->
                <div class="space-y-3">
                    <p class="text-xs text-neutral-400">
                        Apakah Anda yakin ingin menghapus metode pembayaran berikut?
                    </p>

                    <div class="flex items-center gap-2 px-3 py-2 bg-[#121212] border border-[#222] rounded-md">
                        <i class="fa-solid ${icon} text-base shrink-0"></i>
                        <span class="text-xs sm:text-sm font-bold text-neutral-100 tracking-wide">${target}</span>
                    </div>

                    <!-- Warning Points -->
                    <div class="p-2.5 bg-amber-500/10 border border-amber-500/25 rounded space-y-1.5">
                        <div class="flex items-start gap-2">
                            <i class="fa-solid fa-ban text-amber-400 text-xs mt-0.5 shrink-0"></i>
                            <p class="text-[11px] text-amber-200/90 leading-tight">
                                <strong class="text-amber-300">Transaksi Baru:</strong> Metode ini tidak akan lagi muncul sebagai opsi pilihan di Kasir, POS, Refill, dan Kiosk.
                            </p>
                        </div>
                        <div class="flex items-start gap-2">
                            <i class="fa-solid fa-shield-halved text-emerald-400 text-xs mt-0.5 shrink-0"></i>
                            <p class="text-[11px] text-emerald-200/90 leading-tight">
                                <strong class="text-emerald-300">Riwayat Transaksi Aman:</strong> Transaksi lama yang pernah dibayar memakai metode ini <strong class="underline decoration-emerald-500/50">TIDAK akan menjadi null</strong> dan laporan keuangan tetap akurat.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Footer Actions -->
                <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#1c1c1c]">
                    <button type="button" id="modal-cancel-delete-method"  data-on-click="Modal.closeModal"
                        class="px-3.5 py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-xs font-bold rounded transition-colors focus:ring-1 focus:ring-neutral-400">
                        Batal
                    </button>
                    <button type="button" id="modal-confirm-delete-method"  data-on-click="Settings.removePaymentMethod" data-on-click-args='${JSON.stringify([index]).split("'").join("&#39;")}'
                        class="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow-sm active:scale-95">
                        <i class="fa-solid fa-trash-can text-[11px]"></i>
                        <span>Hapus Metode</span>
                    </button>
                </div>
            </div>`;

        Modal.show(modalHtml);

        // Autofocus tombol Batal untuk proteksi accidental enter
        setTimeout(() => {
            const cancelBtn = document.getElementById('modal-cancel-delete-method');
            if (cancelBtn) cancelBtn.focus();
        }, 50);
    },
    async addPaymentMethod(val = null) {
        if (val && val.dataset) val = val.dataset.method;
        let cleanVal = '';
        if (typeof val === 'string' && val.trim()) {
            cleanVal = val.trim();
        } else {
            const inputEl = document.getElementById('new-payment-method-input');
            cleanVal = inputEl ? inputEl.value.trim() : '';
        }

        if (!cleanVal) {
            Toast.error('Ketik nama metode pembayaran yang ingin ditambahkan');
            return;
        }

        if (cleanVal.length > 50) {
            Toast.error('Nama metode pembayaran maksimal 50 karakter');
            return;
        }

        if (!this.currentPaymentMethods) this.currentPaymentMethods = [];

        // Validasi: pastikan metode yang ditambahkan adalah non-tunai/digital
        const lowerVal = cleanVal.toLowerCase();
        if (lowerVal !== 'tunai' && (lowerVal.includes('tunai') || lowerVal.includes('cash'))) {
            Toast.warning("Uang fisik/cash sudah otomatis dikelola oleh sistem sebagai 'Tunai'. Tambahkan hanya metode pembayaran digital/non-tunai (contoh: QRIS, Transfer Bank, DANA, EDC).");
            return;
        }

        // Cek duplikat (case insensitive)
        const exists = this.currentPaymentMethods.some(m => m.toLowerCase() === cleanVal.toLowerCase());
        if (exists) {
            Toast.error(`Metode "${cleanVal}" sudah ada`);
            return;
        }

        this.currentPaymentMethods.push(cleanVal);

        const inputEl = document.getElementById('new-payment-method-input');
        if (inputEl) inputEl.value = '';

        this.renderPaymentMethods();
        await this.savePaymentMethods();
    },
    async removePaymentMethod(index) {
        if (!this.currentPaymentMethods || !this.currentPaymentMethods[index]) return;

        const target = this.currentPaymentMethods[index];
        if (target.toLowerCase() === 'tunai') {
            Toast.error('Metode Tunai adalah metode dasar dan tidak dapat dihapus');
            return;
        }

        // Close modal if open
        if (typeof Modal !== 'undefined' && Modal.closeModal) {
            Modal.closeModal();
        }

        this.currentPaymentMethods.splice(index, 1);
        this.renderPaymentMethods();
        await this.savePaymentMethods(true);
        Toast.success(`Metode "${target}" berhasil dihapus`);
    },
    switchPaymentMobileView(view) {
        const colMethods = document.getElementById('payment-col-methods');
        const colQris = document.getElementById('payment-col-qris');
        const pillMethods = document.getElementById('payment-mobile-pill-methods');
        const pillQris = document.getElementById('payment-mobile-pill-qris');

        if (!colMethods || !colQris) return;

        if (view === 'qris') {
            colMethods.classList.add('hidden');
            colQris.classList.remove('hidden');

            if (pillMethods && pillQris) {
                pillMethods.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
                pillQris.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
        } else {
            colMethods.classList.remove('hidden');
            colQris.classList.add('hidden');

            if (pillMethods && pillQris) {
                pillMethods.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
                pillQris.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        }
    },
    };
})();
