window.__TM_MenuCartPayment = {
    _checkoutTotal: 0,
    _checkoutPcKode: null,

    onPaymentMethodChange() {
        const select = document.getElementById('payment-method-select');
        const tunaiInput = document.getElementById('payment-tunai-input');
        const shortcutContainer = document.getElementById('payment-shortcut-container');
        if (!select || !tunaiInput) return;

        const val = select.value.toLowerCase().trim();
        const isCash = val === 'tunai' || val === 'cash';

        if (isCash) {
            tunaiInput.readOnly = false;
            tunaiInput.value = '0';
            tunaiInput.classList.remove('bg-[#1a1a1a]', 'text-neutral-500');
            tunaiInput.classList.add('bg-[#050505]', 'text-neutral-100');
            if (shortcutContainer) shortcutContainer.classList.remove('opacity-40', 'pointer-events-none');
        } else {
            tunaiInput.readOnly = true;
            tunaiInput.value = Utils.formatRupiah(this._checkoutTotal).replace('Rp', '');
            tunaiInput.classList.remove('bg-[#050505]', 'text-neutral-100');
            tunaiInput.classList.add('bg-[#1a1a1a]', 'text-neutral-500');
            if (shortcutContainer) shortcutContainer.classList.add('opacity-40', 'pointer-events-none');
        }
        this.hitungKembalian();
    },

    hitungKembalian() {
        const tunaiInput = document.getElementById('payment-tunai-input');
        const kembalianDisplay = document.getElementById('payment-kembalian-text');
        const submitBtn = document.getElementById('btn-submit-payment');
        if (!tunaiInput || !kembalianDisplay || !submitBtn) return;

        const total = this._checkoutTotal;
        const tunaiStr = tunaiInput.value.replace(/\D/g, '');
        const tunai = parseInt(tunaiStr) || 0;
        const kembalian = tunai - total;

        if (tunai >= total && total > 0) {
            kembalianDisplay.textContent = Utils.formatRupiah(kembalian);
            kembalianDisplay.className = 'text-base sm:text-lg font-black text-emerald-400 font-mono tabular-nums';
            submitBtn.disabled = false;
            submitBtn.className = 'px-4 py-1.5 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow';
        } else {
            kembalianDisplay.textContent = 'Rp0';
            kembalianDisplay.className = 'text-base sm:text-lg font-black text-neutral-100 font-mono tabular-nums';
            submitBtn.disabled = true;
            submitBtn.className = 'px-4 py-1.5 bg-neutral-100 hover:bg-white disabled:bg-[#1a1a1a] disabled:text-neutral-500 disabled:cursor-not-allowed text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow';
        }
    },

    setTunai(nominal) {
        const input = document.getElementById('payment-tunai-input');
        if (input) { 
            input.value = nominal; 
            Utils.formatInputRupiah(input);
            this.hitungKembalian(); 
        }
    },

    setTunaiPas() {
        const input = document.getElementById('payment-tunai-input');
        if (input) { 
            input.value = this._checkoutTotal; 
            Utils.formatInputRupiah(input);
            this.hitungKembalian(); 
        }
    },
};
