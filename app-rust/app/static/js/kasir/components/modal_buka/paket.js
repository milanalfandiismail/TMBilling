// app/static/js/kasir/components/modal_buka/paket.js

(function () {
    window.__TM_BukaModalParts = window.__TM_BukaModalParts || {};
    window.__TM_BukaModalParts.paket = {
    async loadPaket() {
        const grid = document.getElementById('paket-grid-container');
        const badge = document.getElementById('buka-total-paket-badge');

        try {
            const data = await API.paket.list({ aktif_only: true });
            const allPaket = Array.isArray(data) ? data : (data.paket || data.paket_list || []);

            let filteredPaket = [];
            if (this.pcGrup) {
                const targetGrup = String(this.pcGrup).toLowerCase();
                filteredPaket = allPaket.filter(p => {
                    const pg = String(p.grup || '').toLowerCase();
                    if (targetGrup === 'reguler') {
                        return pg === 'reguler' || pg === '';
                    }
                    return pg === targetGrup;
                });
            } else {
                filteredPaket = allPaket;
            }

            this._currentPaketList = filteredPaket;
            this._page = 1;
            if (badge) badge.innerText = `${filteredPaket.length} Paket Aktif`;

            if (filteredPaket.length === 0) {
                if (grid) grid.innerHTML = `<div class="text-center py-12 text-neutral-500 text-xs lg:text-base">Belum ada paket aktif untuk zona ini</div>`;
                return;
            }

            if (grid) {
                grid.innerHTML = filteredPaket.map((p, idx) => {
                    const durasi = p.durasi || p.durasi_menit || 0;
                    const isSelected = p.id === this._selectedPaketId;
                    const pricePerPc = p.harga || 0;
                    const totalPrice = this.isBatch ? pricePerPc * this.pcList.length : pricePerPc;

                    return `
                        <div class="select-item flex items-center justify-between p-3 md:p-3.5 bg-[#171717] border rounded transition-all gap-4 cursor-pointer ${isSelected ? 'border-neutral-400' : 'border-[#262626] hover:border-neutral-500'}"
                            data-paket-index="${idx}" data-paket-id="${p.id}" data-on-click="BukaModal.selectPaket" data-on-click-args='${JSON.stringify([p.id]).split("'").join("&#39;")}'>
                            <div class="flex items-center gap-3 min-w-0 flex-1">
                                <input type="checkbox" id="chk-paket-${p.id}" ${isSelected ? 'checked' : ''} tabindex="-1" class="pointer-events-none w-4 h-4 rounded border-[#262626] bg-[#050505] shrink-0 accent-neutral-300">
                                <label for="chk-paket-${p.id}" class="pointer-events-none cursor-pointer min-w-0 flex-1 select-none flex flex-col justify-center py-0.5">
                                    <span class="font-bold text-xs lg:max-xl:text-sm xl:text-base text-neutral-200 break-words whitespace-normal" title="${Utils.escapeHtml(p.nama)}">${Utils.escapeHtml(p.nama)}</span>
                                    <span class="font-mono text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-400 flex items-center gap-1.5 mt-0.5">
                                        <span>${Utils.formatDurasiFriendly(durasi)}</span>
                                        <span class="text-neutral-600">&bull;</span>
                                        <span class="text-emerald-400 font-bold">${Utils.formatRupiah(pricePerPc)}</span>
                                        ${this.isBatch ? `<span class="text-neutral-500 font-mono">(@ PC)</span>` : ''}
                                    </span>
                                </label>
                            </div>
                            <div class="text-right shrink-0">
                                <div class="font-black text-xs lg:max-xl:text-sm xl:text-base text-neutral-200 font-mono">${Utils.formatRupiah(totalPrice)}</div>
                                ${this.isBatch ? `<div class="text-[9px] text-neutral-500 font-mono">${this.pcList.length} PC</div>` : ''}
                            </div>
                        </div>
                    `;}).join('');
                this._applyPage();
            }
        } catch (err) {
            console.error(err);
            if (grid) grid.innerHTML = `<div class="text-center py-12 text-red-400 text-xs lg:text-base">Gagal memuat paket: ${Utils.escapeHtml(err.message)}</div>`;
        }
    },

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
        document.querySelectorAll('#paket-grid-container [data-paket-index]').forEach(el => {
            const idx = parseInt(el.getAttribute('data-paket-index'), 10);
            el.style.display = (idx >= start && idx < end) ? '' : 'none';
        });
        const label = document.getElementById('buka-paket-page-label');
        if (label) label.textContent = 'Halaman ' + this._page + ' / ' + totalPages;
        const prev = document.getElementById('buka-paket-prev');
        const next = document.getElementById('buka-paket-next');
        if (prev) prev.disabled = this._page <= 1;
        if (next) next.disabled = this._page >= totalPages;
    },
    };
})();
