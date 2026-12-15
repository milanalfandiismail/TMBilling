// app/static/js/kasir/modules/member/member_refill.js

const MemberRefill = {
    _currentPaketList: [],
    _paketList: [],
    _paketCardHtml: null,
    _selections: {},
    _paketPage: 1,
    _paketPerPage: 8,

    _pageSize() {
        const w = window.innerWidth;
        if (w >= 1536) return 6;
        if (w >= 1024) return 5;
        if (w >= 640) return 4;
        return 3;
    },

    reset() {
        this._currentPaketList = [];
        this._paketList = [];
        this._paketCardHtml = null;
        this._selections = {};
        this._paketPage = 1;
    },

    async tambahWaktu(memberId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        let paymentMethods = ["Tunai", "QRIS", "Transfer Bank"];
        try {
            const settingsData = await API.settings.getAll();
            if (settingsData && settingsData.success && settingsData.settings.payment_methods) {
                paymentMethods = settingsData.settings.payment_methods.split(',').map(s => s.trim());
            }
        } catch (e) {
            console.error("Gagal memuat metode pembayaran:", e);
        }

        try {
            const response = await API.member.get(memberId);
            const member = response.member || response;
            if (!member) return Toast.error('Data tidak ditemukan');

            const mGrup = (typeof member.grup === 'object' ? member.grup.nama : member.grup) || 'reguler';
            const paketData = await API.paket.list({ aktif_only: true });
            const paketListFull = paketData.paket || paketData.paket_list || [];
            const paketList = paketListFull.filter(p => {
                const pGrup = (typeof p.grup === 'object' ? p.grup.nama : p.grup) || 'reguler';
                return pGrup.toLowerCase() === mGrup.toLowerCase();
            });
            if (!paketList.length) return Toast.error(`Tidak ada paket aktif untuk zona ${mGrup.toUpperCase()}`);

            this.reset();
            this._currentPaketList = paketList;
            this._paketPerPage = this._pageSize();

            const renderPaketCard = (p) => {
                const durasi = (p.durasi_menit !== undefined ? p.durasi_menit : (p.durasi || 0));
                return `
                    <div class="flex items-center justify-between p-3 md:p-3.5 bg-[#171717] border border-[#262626] rounded transition-all gap-4 select-item relative hover:border-neutral-500" data-paket-index="${paketList.indexOf(p)}" data-paket-id="${p.id}">
                        <div class="flex items-center gap-3 min-w-0 flex-1">
                            <input type="checkbox" id="mem-chk-paket-${p.id}" value="${p.id}" data-on-change="MemberRefill.togglePaketSelection" data-on-change-args='${JSON.stringify([p.id]).split("'").join("&#39;")}' class="w-4 h-4 rounded text-neutral-100 border-[#262626] focus:ring-neutral-500 bg-[#050505] focus:ring-2 cursor-pointer shrink-0">
                            <label for="mem-chk-paket-${p.id}" class="cursor-pointer min-w-0 flex-1 select-none flex flex-col justify-center py-0.5">
                                <span class="font-bold text-xs lg:max-xl:text-sm xl:text-base text-neutral-200 break-words whitespace-normal" title="${Utils.escapeHtml(p.nama)}">${Utils.escapeHtml(p.nama)}</span>
                                <span class="font-mono text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-400 flex items-center gap-1.5 mt-0.5">
                                    <span>${Utils.formatDurasiFriendly(durasi)}</span>
                                    <span class="text-neutral-600">&bull;</span>
                                    <span class="text-emerald-400 font-bold">${Utils.formatRupiah(p.harga || 0)}</span>
                                </span>
                            </label>
                        </div>
                        <!-- Qty input for this package -->
                        <div class="flex items-center bg-[#050505] border border-[#262626] rounded overflow-hidden h-8 lg:max-xl:h-9 xl:h-10 opacity-45 pointer-events-none transition-all shrink-0" id="mem-qty-container-${p.id}">
                            <button data-on-click="MemberRefill.adjustPaketQty" data-on-click-args='${JSON.stringify([parseInt(p.id, 10), -1]).split("'").join("&#39;")}' class="w-7 lg:max-xl:w-8 xl:w-9 h-full bg-[#1a1a1a] hover:bg-[#222] text-neutral-300 font-bold text-xs lg:max-xl:text-xs xl:text-base transition-colors flex items-center justify-center select-none" type="button">-</button>
                            <input type="number" id="mem-qty-paket-${p.id}" value="1" min="1" max="100" readonly class="no-spinners w-10 lg:max-xl:w-12 xl:w-14 h-full text-center bg-transparent border-none text-xs lg:max-xl:text-xs xl:text-base font-mono font-bold focus:ring-0 focus:outline-none p-0 !border-0 cursor-default select-none pointer-events-none" style="background-color: transparent !important; border: 0 !important;">
                            <button data-on-click="MemberRefill.adjustPaketQty" data-on-click-args='${JSON.stringify([parseInt(p.id, 10), 1]).split("'").join("&#39;")}' class="w-7 lg:max-xl:w-8 xl:w-9 h-full bg-[#1a1a1a] hover:bg-[#222] text-neutral-300 font-bold text-xs lg:max-xl:text-xs xl:text-base transition-colors flex items-center justify-center select-none" type="button">+</button>
                        </div>
                    </div>
                `;
            };

            const html = `
                <div id="modal-member-refill-card" class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3.5 sm:p-5 md:p-6 max-w-md md:max-w-4xl lg:max-w-5xl xl:max-w-6xl 2xl:max-w-[1500px] w-full max-h-[90dvh] mx-auto flex flex-col my-auto shadow-2xl relative overflow-hidden">
                    <!-- Header -->
                    <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#1c1c1c] shrink-0">
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 lg:max-xl:w-10 lg:max-xl:h-10 xl:w-11 xl:h-11 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                                <svg class="w-4 h-4 lg:max-xl:w-5 lg:max-xl:h-5 xl:w-5 xl:h-5 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                            </div>
                            <div>
                                <h3 class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider">Tambah Waktu Member</h3>
                                <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 mt-0.5 font-mono">
                                    ${Utils.escapeHtml(member.username)} &middot; <span class="text-neutral-300 font-bold">${Utils.escapeHtml(mGrup.toUpperCase())}</span>
                                </p>
                            </div>
                        </div>
                        <button data-on-click="Modal.closeModal" class="w-8 h-8 lg:max-xl:w-9 lg:max-xl:h-9 xl:w-10 xl:h-10 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-lg leading-none">&times;</button>
                    </div>

                    <!-- Body (2-Column on lg/xl/2xl) -->
                    <div class="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 flex-1 min-h-0 overflow-y-auto scrollbar-thin pr-1">
                        <!-- Left Column: Member Info and Total Preview -->
                        <div class="lg:col-span-1 space-y-3.5 flex flex-col justify-between">
                            <div class="space-y-3.5">
                                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                    <div class="flex items-center justify-between">
                                        <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Member</div>
                                        <span class="px-2 py-0.5 rounded text-[9px] lg:max-xl:text-[10px] xl:text-xs font-mono font-bold uppercase bg-indigo-950/60 border border-indigo-500/40 text-indigo-300">MEMBER</span>
                                    </div>
                                    <div class="font-bold text-xs lg:max-xl:text-sm xl:text-base text-neutral-100 mt-1 break-words font-mono">${Utils.escapeHtml(member.username)}</div>

                                    <div class="border-t border-[#262626] my-2.5"></div>

                                    <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 uppercase font-bold">Total Waktu Saat Ini</div>
                                    <div class="font-mono font-bold text-neutral-200 text-xs lg:max-xl:text-sm xl:text-base mt-0.5">${Utils.formatDurasiFriendly(member.waktu_saved || member.waktu_tersimpan || 0)}</div>
                                </div>

                                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                    <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Total Tambahan Waktu</div>
                                    <div class="text-sm lg:max-xl:text-base xl:text-lg font-black text-neutral-200 mt-1" id="tambah-waktu-total-preview">Pilih paket terlebih dahulu</div>
                                </div>

                                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                    <label class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider block mb-1.5">Metode Bayar</label>
                                    <select id="member-refill-metode-pembayaran"
                                        class="w-full px-3 py-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs lg:max-xl:text-xs xl:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 font-bold transition-all">
                                        ${paymentMethods.map(m => `<option value="${Utils.escapeHtml(m)}">${Utils.escapeHtml(m)}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <!-- Right Column: Package List (Smooth Scrollable) -->
                        <div class="lg:col-span-2 xl:col-span-3 flex flex-col space-y-2.5 min-h-0">
                            <div class="flex items-center justify-between shrink-0">
                                <label class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 uppercase font-bold tracking-wider font-mono block">Pilih Paket &amp; Tentukan Kuantitas</label>
                                <span class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono">${paketList.length} Paket Aktif (${Utils.escapeHtml(mGrup.toUpperCase())})</span>
                            </div>

                            <div id="mem-paket-cards" class="space-y-2 flex-1 overflow-y-auto pr-1.5 scrollbar-thin max-h-[380px] md:max-h-[460px] lg:max-h-[520px] xl:max-h-[580px] min-h-[220px]"></div>

                            <div id="mem-paket-pagination" class="flex items-center justify-between shrink-0 pt-1 mt-1 border-t border-[#1c1c1c]"></div>
                        </div>
                    </div>

                    <!-- Footer: Action Buttons -->
                    <div class="flex gap-3 justify-end mt-4 pt-3 border-t border-[#1c1c1c] shrink-0">
                        <button data-on-click="Modal.closeModal" class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">Batal</button>
                        <button data-on-click="Member.doAddWaktu" data-on-click-args='${JSON.stringify([memberId]).split("'").join("&#39;")}' class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-100 hover:bg-neutral-200 text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">Konfirmasi Penambahan</button>
                    </div>
                </div>`;

            Modal.show(html);

            this._paketList = paketList;
            this._paketCardHtml = renderPaketCard;
            this._renderPaketList();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    _renderPaketList() {
        const container = document.getElementById('mem-paket-cards');
        if (!container) return;
        const paketList = this._paketList || [];
        const totalPages = Math.max(1, Math.ceil(paketList.length / this._paketPerPage));
        if (this._paketPage > totalPages) this._paketPage = totalPages;
        if (this._paketPage < 1) this._paketPage = 1;
        const start = (this._paketPage - 1) * this._paketPerPage;
        const pageData = paketList.slice(start, start + this._paketPerPage);
        container.innerHTML = pageData.map(p => this._paketCardHtml(p)).join('');
        this._renderPaketPagination(totalPages);
        pageData.forEach(p => this._applyPaketVisual(p.id));
        this.updateTotalPreview();
    },

    paketPage(delta) {
        const paketList = this._paketList || [];
        const totalPages = Math.max(1, Math.ceil(paketList.length / this._paketPerPage));
        this._paketPage = Math.min(totalPages, Math.max(1, this._paketPage + delta));
        this._renderPaketList();
    },

    _renderPaketPagination(totalPages) {
        const container = document.getElementById('mem-paket-pagination');
        if (!container) return;
        container.innerHTML = `
            <button type="button" data-on-click="MemberRefill.paketPage" data-on-click-args='[-1]' id="mem-paket-prev" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40" ${this._paketPage <= 1 ? 'disabled' : ''}>Sebelumnya</button>
            <span id="mem-paket-page-label" class="text-[10px] font-mono font-bold text-neutral-400">Halaman ${this._paketPage} / ${totalPages}</span>
            <button type="button" data-on-click="MemberRefill.paketPage" data-on-click-args='[1]' id="mem-paket-next" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40" ${this._paketPage >= totalPages ? 'disabled' : ''}>Berikutnya</button>`;
    },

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

window.MemberRefill = MemberRefill;
