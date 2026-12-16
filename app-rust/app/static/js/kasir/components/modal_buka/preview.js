// app/static/js/kasir/components/modal_buka/preview.js

(function () {
    window.__TM_BukaModalParts = window.__TM_BukaModalParts || {};
    window.__TM_BukaModalParts.preview = {
    selectPaket(paketId) {
        this._selectedPaketId = paketId;
        const hiddenInput = document.getElementById('buka-paket');
        if (hiddenInput) hiddenInput.value = String(this._selectedPaketId);

        // Update card active classes
        document.querySelectorAll('#paket-grid-container .select-item').forEach(el => {
            const isMatch = parseInt(el.dataset.paketId) === this._selectedPaketId;
            el.classList.toggle('border-neutral-400', isMatch);
            el.classList.toggle('border-[#262626]', !isMatch);
            const cb = el.querySelector('input[type="checkbox"]');
            if (cb) cb.checked = isMatch;
        });

        this.updatePreview();
    },

    updatePreview() {
        const previewEl = document.getElementById('buka-paket-preview');
        const previewText = document.getElementById('buka-guest-preview-text');
        const inputGuest = document.getElementById('buka-guest');
        const prefix = (inputGuest ? inputGuest.value.trim() : '') || (this.isBatch ? 'Squad' : 'Guest');

        if (this.isBatch && previewText) {
            previewText.innerText = `Format: ${prefix}-1, ${prefix}-2, ${prefix}-3... (${this.pcList.length} PC)`;
        }

        if (!previewEl) return;

        const paket = (this._currentPaketList || []).find(p => p.id === this._selectedPaketId);
        if (paket) {
            const durasi = paket.durasi || paket.durasi_menit || 0;
            const pricePerPc = paket.harga || 0;
            const totalPrice = this.isBatch ? pricePerPc * this.pcList.length : pricePerPc;

            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            previewEl.innerHTML = `
                <div class="font-bold text-xs lg:text-sm text-neutral-100 font-mono">${Utils.escapeHtml(paket.nama)}</div>
                <div class="flex items-center justify-between text-[11px] lg:text-xs font-mono mt-1 pt-1 border-t border-[#222]">
                    <span class="text-neutral-400">${Utils.formatDurasiFriendly(durasi)}</span>
                    <span class="font-bold text-emerald-400">${Utils.formatRupiah(totalPrice)}</span>
                </div>
                ${this.isBatch ? `
                <div class="text-[10px] text-neutral-500 font-mono mt-0.5 text-right">
                    (${this.pcList.length} × ${Utils.formatRupiah(pricePerPc)})
                </div>` : ''}
            `;
            const hiddenInput = document.getElementById('buka-paket');
            if (hiddenInput) hiddenInput.value = String(paket.id);
        } else {
            previewEl.innerHTML = `<span class="text-xs text-neutral-500 italic">Pilih paket di daftar sebelah</span>`;
        }
    },
    };
})();
