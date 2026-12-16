// app/static/js/kasir/modules/member/member_refill.js

(function () {
    window.__TM_MemberRefillSelection = {
    _applyPaketVisual(paketId) {
        const chk = document.getElementById(`mem-chk-paket-${paketId}`);
        const container = document.getElementById(`mem-qty-container-${paketId}`);
        const card = document.querySelector(`.select-item[data-paket-id="${paketId}"]`);
        const qtyInput = document.getElementById(`mem-qty-paket-${paketId}`);
        const sel = this._selections[paketId];
        if (!chk) return;
        chk.checked = !!sel;
        if (qtyInput) qtyInput.value = sel ? sel.qty : 1;
        if (container) {
            container.classList.toggle('opacity-45', !sel);
            container.classList.toggle('pointer-events-none', !sel);
        }
        if (card) {
            card.classList.toggle('border-neutral-400', !!sel);
            card.classList.toggle('bg-[#222]', !!sel);
            card.classList.toggle('border-[#262626]', !sel);
            card.classList.toggle('bg-[#171717]', !sel);
        }
    },

    togglePaketSelection(paketId) {
        const chk = document.getElementById(`mem-chk-paket-${paketId}`);
        const container = document.getElementById(`mem-qty-container-${paketId}`);
        const card = document.querySelector(`.select-item[data-paket-id="${paketId}"]`);
        if (!chk || !container) return;

        if (chk.checked) {
            const qtyInputOn = document.getElementById(`mem-qty-paket-${paketId}`);
            this._selections[paketId] = { checked: true, qty: Math.max(1, Math.min(100, parseInt(qtyInputOn ? qtyInputOn.value : 1, 10) || 1)) };
        } else {
            delete this._selections[paketId];
        }

        if (chk.checked) {
            container.classList.remove('opacity-45', 'pointer-events-none');
            if (card) {
                card.classList.remove('border-[#262626]', 'bg-[#171717]');
                card.classList.add('border-neutral-400', 'bg-[#222]');
            }
        } else {
            container.classList.add('opacity-45', 'pointer-events-none');
            if (card) {
                card.classList.remove('border-neutral-400', 'bg-[#222]');
                card.classList.add('border-[#262626]', 'bg-[#171717]');
            }
            const qtyInput = document.getElementById(`mem-qty-paket-${paketId}`);
            if (qtyInput) qtyInput.value = 1;
        }

        this.updateTotalPreview();
    },

    adjustPaketQty(paketId, delta) {
        const qtyInput = document.getElementById(`mem-qty-paket-${paketId}`);
        if (!qtyInput) return;

        let val = parseInt(qtyInput.value, 10) || 1;
        val = Math.max(1, Math.min(100, val + delta));
        qtyInput.value = val;
        if (this._selections[paketId]) this._selections[paketId].qty = val;

        this.updateTotalPreview();
    },

    updateTotalPreview() {
        const previewEl = document.getElementById('tambah-waktu-total-preview');
        if (!previewEl) return;

        let totalMenit = 0;
        let totalHarga = 0;
        let checkedCount = 0;

        Object.keys(this._selections || {}).forEach(idStr => {
            const paketId = parseInt(idStr, 10);
            const sel = this._selections[idStr];
            if (!sel || !sel.checked) return;
            const qty = Math.max(1, Math.min(100, sel.qty || 1));
            sel.qty = qty;
            const paket = (this._paketList || []).find(p => parseInt(p.id, 10) === paketId);
            if (paket) {
                const durasi = (paket.durasi_menit !== undefined ? paket.durasi_menit : (paket.durasi || 0));
                totalMenit += durasi * qty;
                totalHarga += (paket.harga || 0) * qty;
                checkedCount += qty;
            }
        });

        if (checkedCount > 0) {
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            previewEl.innerHTML = `
                <div class="text-emerald-400 font-mono text-sm lg:text-base font-black">+${Utils.formatDurasiFriendly(totalMenit)}</div>
                <div class="text-xs lg:text-sm font-mono text-neutral-300 font-bold mt-0.5">${Utils.formatRupiah(totalHarga)}</div>`;
        } else {
            previewEl.innerHTML = '<span class="text-xs text-neutral-500 italic font-normal">Pilih paket terlebih dahulu</span>';
        }
    }
    };
})();
