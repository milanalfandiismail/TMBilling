window.__TM_MenuCartCheckout = {
    async checkout() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (this.cart.length === 0) {
            Toast.error("Keranjang belanja kosong!");
            return;
        }

        let paymentMethods = ["Tunai", "QRIS", "Transfer Bank"];
        try {
            const settingsData = await API.settings.getAll();
            if (settingsData && settingsData.success && settingsData.settings.payment_methods) {
                paymentMethods = settingsData.settings.payment_methods.split(',').map(s => s.trim());
            }
        } catch (e) {
            console.error("Gagal memuat metode pembayaran:", e);
        }

        const pcSelect = document.getElementById("menu-order-pc-select");
        const pcKode = pcSelect?.value || null;

        let total = 0;
        this.cart.forEach(c => { total += c.menu.harga * c.jumlah; });
        const formattedTotal = Utils.formatRupiah(total);
        const targetDest = pcKode === 'Tempat' ? 'Makan di Tempat' : 'Take Away (Bawa Pulang)';

        this._checkoutTotal = total;
        this._checkoutPcKode = pcKode;
        this._checkoutRequestId = Utils.requestId();
        const pecahanHtml = [1000, 2000, 5000, 10000, 20000, 50000, 100000].map(n =>
            `<button type="button" data-nominal="${n}"  data-on-click="Menu.setTunai" data-on-click-args='${JSON.stringify([n]).split("'").join("&#39;")}' class="px-1.5 py-1.5 bg-[#141414] hover:bg-[#202020] border border-[#222] text-[10px] text-neutral-300 font-bold rounded transition-colors text-center font-mono">Rp${(n/1000).toFixed(0)}k</button>`
        ).join('');

        const modalHtml = `
            <div class="bg-[#111] border border-[#2a2a2a] rounded-xl p-3 sm:p-4 max-w-2xl w-[calc(100%-1.5rem)] mx-auto max-h-[92vh] overflow-y-auto scrollbar-thin my-auto shadow-2xl">
                <!-- Header -->
                <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-[#222]">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
                            <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                        </div>
                        <div>
                            <h3 class="text-xs sm:text-sm font-bold text-neutral-100 uppercase tracking-wider">Pembayaran POS</h3>
                            <p class="text-[10px] text-neutral-400 font-medium">${targetDest}</p>
                        </div>
                    </div>
                    <button type="button"  data-on-click="Modal.closeModal" class="w-7 h-7 rounded-lg bg-[#1a1a1a] hover:bg-[#252525] border border-[#2a2a2a] text-neutral-400 hover:text-white flex items-center justify-center text-base leading-none transition-colors">&times;</button>
                </div>

                <!-- 2 Column Layout -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <!-- Kolom Kiri: Total & Ringkasan -->
                    <div class="space-y-2.5">
                        <!-- Total Tagihan Box -->
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg p-3">
                            <span class="text-[9px] uppercase font-bold text-neutral-500 tracking-wider block">Total Tagihan</span>
                            <div class="text-xl sm:text-2xl font-black text-emerald-400 font-mono tabular-nums mt-0.5">${formattedTotal}</div>
                        </div>

                        <!-- Ringkasan Items -->
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg p-2.5 space-y-1.5">
                            <div class="flex items-center justify-between text-[10px] uppercase font-bold text-neutral-500 border-b border-[#181818] pb-1">
                                <span>Menu (${this.cart.length})</span>
                                <span>Subtotal</span>
                            </div>
                            <div class="space-y-1.5 max-h-[130px] overflow-y-auto scrollbar-thin pr-1 text-xs">
                                ${this.cart.map(c => `
                                    <div class="flex items-center justify-between text-[11px] gap-2">
                                        <span class="text-neutral-300 truncate"><strong class="font-mono text-neutral-400">${c.jumlah}x</strong> ${Utils.escapeHtml(c.menu.nama)}</span>
                                        <span class="text-neutral-200 font-mono font-medium shrink-0 tabular-nums">${Utils.formatRupiah(c.menu.harga * c.jumlah)}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Metode Bayar -->
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg p-2.5">
                            <label for="payment-method-select" class="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block mb-1">Metode Bayar</label>
                            <select id="payment-method-select"  data-on-change="Menu.onPaymentMethodChange" 
                                class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 font-bold focus:outline-none focus:border-neutral-500">
                                ${paymentMethods.map(m => `<option value="${Utils.escapeHtml(m)}">${Utils.escapeHtml(m)}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <!-- Kolom Kanan: Input Tunai, Pecahan Cepat, Kembalian -->
                    <div class="space-y-2.5">
                        <!-- Input Tunai -->
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg p-3 space-y-2">
                            <label for="payment-tunai-input" class="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Uang Diterima (Tunai)</label>
                            <div class="relative">
                                <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-xs">Rp</span>
                                <input type="text" inputmode="numeric" id="payment-tunai-input" 
                                    class="w-full pl-8 pr-3 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-neutral-100 text-base font-mono font-bold text-right focus:outline-none focus:border-neutral-400"
                                    placeholder="0"  data-on-input='DOM.chain' data-on-input-args='${JSON.stringify([["Utils.formatInputRupiah", []], ["Menu.hitungKembalian", []]]).split("'").join("&#39;")}' autofocus />
                            </div>

                            <!-- Pecahan Cepat -->
                            <div id="payment-shortcut-container" class="grid grid-cols-4 gap-1 pt-1 transition-opacity">
                                ${pecahanHtml}
                                <button type="button"  data-on-click="Menu.setTunaiPas" class="px-1.5 py-1.5 bg-[#161616] hover:bg-[#222] border border-[#262626] text-[10px] text-emerald-400 font-bold rounded transition-colors text-center font-mono">Uang Pas</button>
                            </div>
                        </div>

                        <!-- Kembalian Display -->
                        <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg p-3 flex items-center justify-between">
                            <span class="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Kembalian</span>
                            <span id="payment-kembalian-text" class="text-base sm:text-lg font-black text-neutral-100 font-mono tabular-nums">Rp0</span>
                        </div>
                    </div>
                </div>

                <!-- Footer Action Buttons -->
                <div class="flex items-center justify-end gap-2 pt-3 mt-3 border-t border-[#1c1c1c]">
                    <button type="button"  data-on-click="Modal.closeModal" class="px-3 py-1.5 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-300 text-xs font-bold rounded transition-colors">Batal</button>
                    <button type="button"  data-on-click="Menu.submitPembayaran" id="btn-submit-payment" disabled 
                        class="px-4 py-1.5 bg-neutral-100 hover:bg-white disabled:bg-[#1a1a1a] disabled:text-neutral-500 disabled:cursor-not-allowed text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                        <span>Proses &amp; Cetak</span>
                    </button>
                </div>
            </div>`;
        Modal.show(modalHtml);
        setTimeout(() => {
            const input = document.getElementById('payment-tunai-input');
            if (input) input.focus();
        }, 200);
    },
};
