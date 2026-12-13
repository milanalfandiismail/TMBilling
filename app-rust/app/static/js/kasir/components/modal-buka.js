// app/static/js/kasir/components/modal-buka.js

const BukaModal = {
    pcKode: null,
    pcGrup: null,
    isBatch: false,
    pcList: [],
    _currentPaketList: [],
    _selectedPaketId: null,
    _page: 1,
    _pageSize() {
        const w = window.innerWidth;
        if (w >= 1536) return 6;
        if (w >= 1024) return 5;
        if (w >= 640) return 4;
        return 3;
    },

    async open(pcKode, pcGrup) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this.isBatch = false;
        this.pcList = [];
        this.pcKode = pcKode;
        this.pcGrup = pcGrup;
        this._selectedPaketId = null;
        await this._renderModal();
    },

    async openBatch(pcList) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!pcList || pcList.length === 0) return;
        this.isBatch = true;
        this.pcList = pcList;
        this.pcKode = pcList.map(p => p.kode).join(', ');
        // If all PCs have same group, use it; otherwise 'semua'
        const groups = [...new Set(pcList.map(p => p.grup || 'reguler'))];
        this.pcGrup = groups.length === 1 ? groups[0] : '';
        this._selectedPaketId = null;
        await this._renderModal();
    },

    async _renderModal() {
        let paymentMethods = ["Tunai", "QRIS", "Transfer Bank"];
        try {
            const settingsData = await API.settings.getAll();
            if (settingsData && settingsData.success && settingsData.settings.payment_methods) {
                paymentMethods = settingsData.settings.payment_methods.split(',').map(s => s.trim());
            }
        } catch (e) {
            console.error("Gagal memuat metode pembayaran:", e);
        }

        const titleText = this.isBatch ? `Buka Sesi Bersama (${this.pcList.length} PC)` : 'Buka Sesi Billing';
        const subTitleText = this.isBatch 
            ? `${this.pcList.length} PC Terpilih &middot; ${this.pcGrup ? Utils.escapeHtml(this.pcGrup.toUpperCase()) : 'MULTI ZONA'}`
            : `${Utils.escapeHtml(this.pcKode)} &middot; ${this.pcGrup ? Utils.escapeHtml(this.pcGrup.toUpperCase()) : 'STANDAR'}`;

        const defaultGuestName = this.isBatch ? 'Squad' : `Guest${String(Math.floor(Math.random() * 9000) + 1000)}`;

        const targetPcDisplay = this.isBatch ? `
            <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                    <span class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Target ${this.pcList.length} Unit PC</span>
                    <span class="text-[10px] text-indigo-400 font-mono font-bold">${this.pcGrup ? Utils.escapeHtml(this.pcGrup.toUpperCase()) : 'MULTI ZONA'}</span>
                </div>
                <div class="flex flex-wrap gap-1.5 max-h-[85px] overflow-y-auto pr-1 scrollbar-thin">
                    ${this.pcList.map(p => `
                        <span class="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#222] border border-[#333] text-neutral-200">
                            ${Utils.escapeHtml(p.kode)}
                        </span>
                    `).join('')}
                </div>
            </div>
        ` : `
            <div>
                <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Target PC &amp; Zona</div>
                <div class="font-bold text-xs lg:text-base text-neutral-200 mt-1 font-mono flex items-center gap-2">
                    <span class="text-neutral-100">${Utils.escapeHtml(this.pcKode)}</span>
                    <span class="text-neutral-500">&bull;</span>
                    <span class="px-2 py-0.5 rounded text-[10px] lg:text-xs bg-[#222] border border-[#333] text-neutral-300 uppercase">${this.pcGrup ? Utils.escapeHtml(this.pcGrup.toUpperCase()) : 'STANDAR'}</span>
                </div>
            </div>
        `;

        const guestLabel = this.isBatch ? 'Prefix Nama Tamu' : 'Nama Tamu / Guest';
        const guestPlaceholder = this.isBatch ? 'Contoh: Squad atau Party' : 'Contoh: Guest1234';

        const modalHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3.5 sm:p-5 md:p-6 max-w-md md:max-w-4xl lg:max-w-5xl xl:max-w-6xl 2xl:max-w-[1500px] w-full max-h-[90dvh] mx-auto flex flex-col my-auto shadow-2xl relative overflow-hidden">
                <!-- Header -->
                <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#1c1c1c] shrink-0">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 lg:max-xl:w-10 lg:max-xl:h-10 xl:w-11 xl:h-11 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                            <svg class="w-4 h-4 lg:max-xl:w-5 lg:max-xl:h-5 xl:w-5 xl:h-5 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        </div>
                        <div>
                            <h3 class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider">${titleText}</h3>
                            <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 mt-0.5 font-mono">${subTitleText}</p>
                        </div>
                    </div>
                    <button  data-on-click="BukaModal.closeModalSafe" class="w-8 h-8 lg:max-xl:w-9 lg:max-xl:h-9 xl:w-10 xl:h-10 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-lg leading-none">&times;</button>
                </div>

                <!-- Body (2-Column on lg/xl/2xl) -->
                <div class="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 flex-1 min-h-0 overflow-y-auto scrollbar-thin pr-1">
                    <!-- Left Column: Sesi Info & Inputs -->
                    <div class="lg:col-span-1 space-y-3.5 flex flex-col justify-between">
                        <div class="space-y-3.5">
                            <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                ${targetPcDisplay}
                            </div>

                            <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                <label for="buka-guest" class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider block mb-1.5">${guestLabel}</label>
                                <input type="text" id="buka-guest" value="${defaultGuestName}" placeholder="${guestPlaceholder}"
                                    class="w-full px-3 py-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 font-bold font-mono transition-all"
                                     data-on-input="BukaModal.updatePreview">
                                ${this.isBatch ? `
                                <p id="buka-guest-preview-text" class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-mono">
                                    Format: ${defaultGuestName}-1, ${defaultGuestName}-2, ...
                                </p>` : `
                                <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-normal font-sans">Maksimal 30 karakter</p>`}
                            </div>

                            <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Paket Terpilih</div>
                                <div class="mt-1" id="buka-paket-preview">
                                    <span class="text-xs text-neutral-500 italic">Pilih paket di daftar sebelah</span>
                                </div>
                            </div>

                            <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                <label for="buka-metode-pembayaran" class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider block mb-1.5">Metode Pembayaran</label>
                                <select id="buka-metode-pembayaran" 
                                    class="w-full px-3 py-2 bg-[#050505] border border-[#262626] rounded text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 font-bold transition-all">
                                    ${paymentMethods.map(m => `<option value="${Utils.escapeHtml(m)}">${Utils.escapeHtml(m)}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- Right Column: Package List (Smooth Scrollable) -->
                    <div class="lg:col-span-2 xl:col-span-3 flex flex-col space-y-2.5 min-h-0">
                        <div class="flex items-center justify-between shrink-0">
                            <label class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 uppercase font-bold tracking-wider font-mono block">Daftar Paket Billing</label>
                            <span id="buka-total-paket-badge" class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono">0 Paket Aktif</span>
                        </div>

                        <!-- Package List Container with smooth scrollbar -->
                        <div id="paket-grid-container" class="space-y-2 flex-1 overflow-y-auto pr-1.5 scrollbar-thin max-h-[380px] md:max-h-[460px] lg:max-h-[520px] xl:max-h-[580px] min-h-[220px]">
                            ${typeof Skeleton !== 'undefined' ? Skeleton.modalTambahPaket(4) : '<div class="text-neutral-500 text-xs py-8 text-center">Memuat paket...</div>'}
                        </div>
                        <div class="flex items-center justify-between shrink-0 pt-1 mt-1 border-t border-[#1c1c1c]">
                            <button type="button"  data-on-click="BukaModal.gantiHalaman" data-on-click-args='[-1]' id="buka-paket-prev" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40">Sebelumnya</button>
                            <span id="buka-paket-page-label" class="text-[10px] font-mono font-bold text-neutral-400"></span>
                            <button type="button"  data-on-click="BukaModal.gantiHalaman" data-on-click-args='[1]' id="buka-paket-next" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40">Berikutnya</button>
                        </div>
                        <input type="hidden" id="buka-paket" value="">
                    </div>
                </div>

                <!-- Footer Actions -->
                <div class="flex gap-3 justify-end mt-4 pt-3 border-t border-[#1c1c1c] shrink-0">
                    <button  data-on-click="BukaModal.closeModalSafe" class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">Batal</button>
                    <button  data-on-click="BukaModal.submit" class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-100 hover:bg-neutral-200 text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">
                        ${this.isBatch ? `Buka ${this.pcList.length} Sesi Sekaligus` : 'Mulai Sesi'}
                    </button>
                </div>
            </div>
        `;
        
        Modal.show(modalHtml);
        await this.loadPaket();
    },

    closeModalSafe() {
        Modal.closeModal();
    },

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

    async submit() {
        let paketId = this._selectedPaketId || document.getElementById('buka-paket')?.value;
        if (!paketId) return Toast.error('Pilih paket terlebih dahulu');

        const inputGuest = document.getElementById('buka-guest');
        const namaGuest = (inputGuest ? inputGuest.value.trim() : '') || (this.isBatch ? 'Squad' : ('Guest' + String(Math.floor(Math.random() * 9000) + 1000)));

        const paket = (this._currentPaketList || []).find(p => p.id === parseInt(paketId));
        if (!paket) return Toast.error('Paket tidak valid');

        const metodePembayaran = document.getElementById('buka-metode-pembayaran')?.value || 'Tunai';

        if (this.isBatch) {
            // Batch Mode Submit
            const pcKodes = this.pcList.map(p => p.kode);
            const pricePerPc = paket.harga || 0;
            const totalPrice = pricePerPc * pcKodes.length;

            const dataLines = [
                { label: 'Target PC', value: `${pcKodes.length} Unit (${pcKodes.slice(0, 4).join(', ')}${pcKodes.length > 4 ? '...' : ''})` },
                { label: 'Prefix Tamu', value: namaGuest },
                { separator: true },
                { label: 'Paket Terpilih', value: '' },
                { label: `- ${paket.nama}`, value: `@ ${Utils.formatRupiah(pricePerPc)}` },
                { separator: true },
                { label: 'Total Durasi', value: Utils.formatDurasiFriendly(paket.durasi || paket.durasi_menit || 0), highlight: true },
                { label: 'Total Tagihan', value: Utils.formatRupiah(totalPrice), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            ];

            ModalConfirmTambah.open({
                title: `Konfirmasi Buka ${pcKodes.length} Sesi Bersama`,
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        const res = await API.sesi.bukaGuestBatch(pcKodes, parseInt(paketId), namaGuest, metodePembayaran);
                        const gagal = res.errors || [];
                        if (gagal.length) {
                            const daftar = gagal.map(e => e.pc_kode + ': ' + e.error).join('; ');
                            Toast.error('Sebagian sesi gagal dibuka — ' + daftar);
                            if (res.total_success > 0 && typeof Dashboard !== 'undefined') Dashboard.load();
                            return false;
                        }
                        Toast.success('Berhasil membuka ' + res.total_success + ' sesi bersama!');
                        Modal.closeModal();
                        if (window.DashboardSelection) {
                            window.DashboardSelection.clearSelection();
                        }
                        if (typeof Dashboard !== 'undefined') Dashboard.load();
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        } else {
            // Single Mode Submit
            const dataLines = [
                { label: 'Target PC', value: this.pcKode },
                { label: 'Nama Guest', value: namaGuest },
                { separator: true },
                { label: 'Paket Terpilih', value: '' },
                { label: `- ${paket.nama}`, value: Utils.formatRupiah(paket.harga || 0) },
                { separator: true },
                { label: 'Total Durasi', value: Utils.formatDurasiFriendly(paket.durasi || paket.durasi_menit || 0), highlight: true },
                { label: 'Total Harga', value: Utils.formatRupiah(paket.harga || 0), highlight: true },
                { label: 'Pembayaran', value: metodePembayaran, highlight: true }
            ];

            ModalConfirmTambah.open({
                title: "Konfirmasi Buka Sesi",
                dataLines: dataLines,
                onConfirm: async () => {
                    try {
                        await API.sesi.bukaGuest(this.pcKode, paketId, namaGuest, metodePembayaran);
                        Toast.success('Sesi guest dibuka di PC ' + this.pcKode);
                        Modal.closeModal();
                        if (typeof Dashboard !== 'undefined') Dashboard.load();
                    } catch (err) {
                        Toast.error(err.message);
                        return false;
                    }
                }
            });
        }
    }
};

window.BukaModal = BukaModal;
