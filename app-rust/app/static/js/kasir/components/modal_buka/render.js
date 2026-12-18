// app/static/js/kasir/components/modal_buka/render.js

(function () {
    window.__TM_BukaModalParts = window.__TM_BukaModalParts || {};
    window.__TM_BukaModalParts.render = {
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
    };
})();
