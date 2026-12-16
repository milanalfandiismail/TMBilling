// app/static/js/kasir/components/modal_tambah/controls.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.controls = {
    gantiHalaman(delta) {
        const totalPages = Math.max(1, Math.ceil(this._currentPaketList.length / this._pageSize()));
        this._page = Math.min(totalPages, Math.max(1, (this._page || 1) + delta));
        this._applyPage();
    },

    _applyPage() {
        const total = this._currentPaketList.length;
        const totalPages = Math.max(1, Math.ceil(total / this._pageSize()));
        if (!this._page || this._page < 1 || this._page > totalPages) this._page = 1;
        const size = this._pageSize();
        const start = (this._page - 1) * size;
        const end = start + size;
        document.querySelectorAll('#modal-tambah-waktu-card [data-paket-index]').forEach(el => {
            const idx = parseInt(el.getAttribute('data-paket-index'), 10);
            el.style.display = (idx >= start && idx < end) ? '' : 'none';
        });
        const label = document.getElementById('tambah-paket-page-label');
        if (label) label.textContent = 'Halaman ' + this._page + ' / ' + totalPages;
        const prev = document.getElementById('tambah-paket-prev');
        const next = document.getElementById('tambah-paket-next');
        if (prev) prev.disabled = this._page <= 1;
        if (next) next.disabled = this._page >= totalPages;
    },

    togglePaketSelection(paketId) {
        const checkbox = document.getElementById(`chk-paket-${paketId}`);
        const qtyContainer = document.getElementById(`qty-container-${paketId}`);
        const card = document.querySelector(`.select-item[data-paket-id="${paketId}"]`);
        
        if (checkbox.checked) {
            qtyContainer.classList.remove('opacity-45', 'pointer-events-none');
            card.classList.add('border-neutral-400', 'bg-[#222]');
            card.classList.remove('bg-[#171717]', 'border-[#262626]');
        } else {
            qtyContainer.classList.add('opacity-45', 'pointer-events-none');
            card.classList.remove('border-neutral-400', 'bg-[#222]');
            card.classList.add('bg-[#171717]', 'border-[#262626]');
        }

        this.updateTotal();
    },

    adjustPaketQty(paketId, delta) {
        const qtyInput = document.getElementById(`qty-paket-${paketId}`);
        if (!qtyInput) return;

        let currentVal = parseInt(qtyInput.value) || 1;
        let newVal = Math.max(1, Math.min(100, currentVal + delta));
        qtyInput.value = newVal;

        this.updateTotal();
    },

    updateTotal() {
        let totalMenit = 0;
        let totalHargaPerPc = 0;
        let selectedCount = 0;

        document.querySelectorAll('input[type="checkbox"][id^="chk-paket-"]:checked').forEach(chk => {
            const paketId = parseInt(chk.value);
            const qtyInput = document.getElementById(`qty-paket-${paketId}`);
            let qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;
            qty = Math.max(1, Math.min(100, qty));
            if (qtyInput) qtyInput.value = qty;
            
            const paket = (this._currentPaketList || []).find(p => p.id === paketId);
            if (paket) {
                totalMenit += (paket.durasi || paket.durasi_menit || 0) * qty;
                totalHargaPerPc += (paket.harga || 0) * qty;
                selectedCount += qty;
            }
        });

        const previewEl = document.getElementById('tambah-paket-total-preview');
        if (!previewEl) return;

        if (selectedCount === 0) {
            previewEl.innerHTML = '<span class="text-xs text-neutral-500 italic font-normal">Pilih paket terlebih dahulu</span>';
        } else {
            const totalTagihan = this.isBatch ? totalHargaPerPc * this.pcList.length : totalHargaPerPc;
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            previewEl.innerHTML = `
                <div class="text-emerald-400 font-mono text-sm lg:text-base font-black">+${Utils.formatDurasiFriendly(totalMenit)}</div>
                <div class="text-xs lg:text-sm font-mono text-neutral-300 font-bold mt-0.5">${Utils.formatRupiah(totalTagihan)}</div>
                ${this.isBatch ? `<div class="text-[10px] text-neutral-500 font-mono">(${this.pcList.length} PC × ${Utils.formatRupiah(totalHargaPerPc)})</div>` : ''}
            `;
        }
    },
    };
})();
