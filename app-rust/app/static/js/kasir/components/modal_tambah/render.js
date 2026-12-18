// app/static/js/kasir/components/modal_tambah/render.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.render = window.__TM_TambahModalParts.render || {};
    Object.assign(window.__TM_TambahModalParts.render, {
        async _renderModal(sesiId, pcGrup) {
            try {
                const data = await this._renderModalData(sesiId, pcGrup);
                if (!data) return;
                const { paymentMethods, grupName } = data;
                const { options, titleHeader, subTitleHeader, targetDisplayCard } = this._renderModalView(data);
            const html = `
                <div id="modal-tambah-waktu-card" class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3.5 sm:p-5 md:p-6 max-w-md md:max-w-4xl lg:max-w-5xl xl:max-w-6xl 2xl:max-w-[1500px] w-full max-h-[90dvh] mx-auto flex flex-col my-auto shadow-2xl relative overflow-hidden">
                    <!-- Header -->
                    <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#1c1c1c] shrink-0">
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 lg:max-xl:w-10 lg:max-xl:h-10 xl:w-11 xl:h-11 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                                <svg class="w-4 h-4 lg:max-xl:w-5 lg:max-xl:h-5 xl:w-5 xl:h-5 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                            </div>
                            <div>
                                <h3 class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider">${titleHeader}</h3>
                                <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 mt-0.5 font-mono">
                                    ${subTitleHeader}
                                </p>
                            </div>
                        </div>
                        <button  data-on-click="Modal.closeModal" class="w-8 h-8 lg:max-xl:w-9 lg:max-xl:h-9 xl:w-10 xl:h-10 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-lg leading-none">&times;</button>
                    </div>

                    <!-- Body (2-Column on lg/xl/2xl) -->
                    <div class="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 flex-1 min-h-0 overflow-y-auto scrollbar-thin pr-1">
                        <!-- Left Column: Sesi Info and Total Preview -->
                        <div class="lg:col-span-1 space-y-3.5 flex flex-col justify-between">
                            <div class="space-y-3.5">
                                ${targetDisplayCard}
                                
                                <!-- Total Preview Card -->
                                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                    <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Total Tambahan Waktu</div>
                                    <div class="text-sm lg:max-xl:text-base xl:text-lg font-black text-neutral-200 mt-1" id="tambah-paket-total-preview">Pilih paket terlebih dahulu</div>
                                </div>

                                <!-- Payment Method Card -->
                                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                                    <label class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider block mb-1.5">Metode Bayar</label>
                                    <select id="tambah-metode-pembayaran" 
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
                                <span class="text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-500 font-mono">${this._currentPaketList.length} Paket Aktif (${Utils.escapeHtml(grupName)})</span>
                            </div>

                            <!-- Package List Container -->
                            <div class="space-y-2 flex-1 overflow-y-auto pr-1.5 scrollbar-thin max-h-[380px] md:max-h-[460px] lg:max-h-[520px] xl:max-h-[580px] min-h-[220px]">
                                ${options}
                            </div>
                            <div class="flex items-center justify-between shrink-0 pt-1 mt-1 border-t border-[#1c1c1c]">
                                <button type="button"  data-on-click="TambahModal.gantiHalaman" data-on-click-args='[-1]' id="tambah-paket-prev" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40">Sebelumnya</button>
                                <span id="tambah-paket-page-label" class="text-[10px] font-mono font-bold text-neutral-400"></span>
                                <button type="button"  data-on-click="TambahModal.gantiHalaman" data-on-click-args='[1]' id="tambah-paket-next" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40">Berikutnya</button>
                            </div>
                        </div>
                    </div>

                    <!-- Footer: Action Buttons -->
                    <div class="flex gap-3 justify-end mt-4 pt-3 border-t border-[#1c1c1c] shrink-0">
                        <button  data-on-click="Modal.closeModal" class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">Batal</button>
                        <button  data-on-click="TambahModal.submit" class="px-3 lg:max-xl:px-3.5 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-100 hover:bg-neutral-200 text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors">
                            ${this.isBatch ? `Tambah Waktu (${this.pcList.length} Sesi)` : 'Konfirmasi Penambahan'}
                        </button>
                    </div>
                </div>
            `;
            Modal.show(html);
            this._applyPage();
        } catch (err) {
            console.error(err);
            Toast.error('Gagal membuka modal: ' + err.message);
        }
        },
    });
})();
