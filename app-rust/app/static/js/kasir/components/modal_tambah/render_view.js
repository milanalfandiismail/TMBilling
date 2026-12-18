// app/static/js/kasir/components/modal_tambah/render_view.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.render = window.__TM_TambahModalParts.render || {};
    Object.assign(window.__TM_TambahModalParts.render, {
        _renderModalView(data) {
            const { grupName, pcKode, targetType, targetName, sisaWaktu } = data;
            const options = this._currentPaketList.map((p, idx) => {
                const durasi = p.durasi || p.durasi_menit || 0;
                const pricePerPc = p.harga || 0;
                const totalPrice = this.isBatch ? pricePerPc * this.pcList.length : pricePerPc;

                return `
                    <div class="flex items-center justify-between p-3 md:p-3.5 bg-[#171717] border border-[#262626] rounded transition-all gap-4 select-item relative hover:border-neutral-500" data-paket-index="${idx}" data-paket-id="${p.id}">
                        <div class="flex items-center gap-3 min-w-0 flex-1">
                            <input type="checkbox" id="chk-paket-${p.id}" value="${p.id}"  data-on-change="TambahModal.togglePaketSelection" data-on-change-args='${JSON.stringify([p.id]).split("'").join("&#39;")}' class="w-4 h-4 rounded text-neutral-100 border-[#262626] focus:ring-neutral-500 bg-[#050505] focus:ring-2 cursor-pointer shrink-0">
                            <label for="chk-paket-${p.id}" class="cursor-pointer min-w-0 flex-1 select-none flex flex-col justify-center py-0.5">
                                <span class="font-bold text-xs lg:max-xl:text-sm xl:text-base text-neutral-200 break-words whitespace-normal" title="${Utils.escapeHtml(p.nama)}">${Utils.escapeHtml(p.nama)}</span>
                                <span class="font-mono text-[10px] lg:max-xl:text-xs xl:text-sm text-neutral-400 flex items-center gap-1.5 mt-0.5">
                                    <span>${Utils.formatDurasiFriendly(durasi)}</span>
                                    <span class="text-neutral-600">&bull;</span>
                                    <span class="text-emerald-400 font-bold">${Utils.formatRupiah(pricePerPc)}</span>
                                    ${this.isBatch ? `<span class="text-neutral-500 font-mono">(@ PC)</span>` : ''}
                                </span>
                            </label>
                        </div>
                        <!-- Qty input for this package -->
                        <div class="flex items-center bg-[#050505] border border-[#262626] rounded overflow-hidden h-8 lg:max-xl:h-9 xl:h-10 opacity-45 pointer-events-none transition-all shrink-0" id="qty-container-${p.id}">
                            <button  data-on-click="TambahModal.adjustPaketQty" data-on-click-args='${JSON.stringify([parseInt(p.id, 10), -1]).split("'").join("&#39;")}' class="w-7 lg:max-xl:w-8 xl:w-9 h-full bg-[#1a1a1a] hover:bg-[#222] text-neutral-300 font-bold text-xs lg:max-xl:text-xs xl:text-base transition-colors flex items-center justify-center select-none" type="button">-</button>
                            <input type="number" id="qty-paket-${p.id}" value="1" min="1" max="100" readonly class="no-spinners w-10 lg:max-xl:w-12 xl:w-14 h-full text-center bg-transparent border-none text-xs lg:max-xl:text-xs xl:text-base font-mono font-bold focus:ring-0 focus:outline-none p-0 !border-0 cursor-default select-none pointer-events-none" style="background-color: transparent !important; border: 0 !important;">
                            <button  data-on-click="TambahModal.adjustPaketQty" data-on-click-args='${JSON.stringify([parseInt(p.id, 10), 1]).split("'").join("&#39;")}' class="w-7 lg:max-xl:w-8 xl:w-9 h-full bg-[#1a1a1a] hover:bg-[#222] text-neutral-300 font-bold text-xs lg:max-xl:text-xs xl:text-base transition-colors flex items-center justify-center select-none" type="button">+</button>
                        </div>
                    </div>
                `;
            }).join('');

            const titleHeader = this.isBatch ? `Tambah Waktu Bersama (${this.pcList.length} Sesi)` : 'Tambah Waktu Sesi';
            const subTitleHeader = this.isBatch 
                ? `${this.pcList.length} PC Aktif &middot; ${Utils.escapeHtml(grupName)}`
                : `${Utils.escapeHtml(pcKode)} &middot; <span class="text-neutral-300 font-bold">${Utils.escapeHtml(targetName)}</span> &middot; ${Utils.escapeHtml(grupName)}`;

            const targetDisplayCard = this.isBatch ? `
                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4 space-y-2">
                    <div class="flex items-center justify-between">
                        <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">Target ${this.pcList.length} Sesi Aktif</div>
                        <span class="px-2 py-0.5 rounded text-[9px] lg:max-xl:text-[10px] xl:text-xs font-mono font-bold bg-indigo-950/60 border border-indigo-500/40 text-indigo-300 uppercase">BATCH</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5 max-h-[85px] overflow-y-auto pr-1 scrollbar-thin">
                        ${this.pcList.map(p => `
                            <span class="px-2 py-0.5 rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-mono font-bold bg-[#222] border border-[#333] text-neutral-200">
                                ${Utils.escapeHtml(p.kode)}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : `
                <div class="bg-[#171717] border border-[#262626] rounded p-3.5 sm:p-4">
                    <div class="flex items-center justify-between">
                        <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 font-bold uppercase tracking-wider">${targetType}</div>
                        <span class="px-2 py-0.5 rounded text-[9px] lg:max-xl:text-[10px] xl:text-xs font-mono font-bold uppercase ${this._sesiInfo?.tipe === 'member' ? 'bg-indigo-950/60 border border-indigo-500/40 text-indigo-300' : 'bg-amber-950/60 border border-amber-500/40 text-amber-300'}">
                            ${this._sesiInfo?.tipe === 'member' ? 'MEMBER' : 'GUEST'}
                        </span>
                    </div>
                    <div class="font-bold text-xs lg:max-xl:text-sm xl:text-base text-neutral-100 mt-1 break-words font-mono">${Utils.escapeHtml(targetName)}</div>
                    
                    <div class="border-t border-[#262626] my-2.5"></div>
                    
                    <div class="grid grid-cols-2 gap-2 text-left">
                        <div>
                            <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 uppercase font-bold">Target PC</div>
                            <div class="font-mono font-bold text-neutral-200 text-xs lg:max-xl:text-sm xl:text-base mt-0.5">${Utils.escapeHtml(pcKode)}</div>
                        </div>
                        <div>
                            <div class="text-[9px] lg:max-xl:text-xs xl:text-sm text-neutral-400 uppercase font-bold">Sisa Waktu</div>
                            <div id="tambah-modal-sisa-waktu" class="font-mono font-bold text-neutral-200 text-xs lg:max-xl:text-sm xl:text-base mt-0.5">${Utils.formatDurasiFriendly(sisaWaktu)}</div>
                        </div>
                    </div>
                </div>
            `;
            return { options, titleHeader, subTitleHeader, targetDisplayCard };
        }
    });
})();
