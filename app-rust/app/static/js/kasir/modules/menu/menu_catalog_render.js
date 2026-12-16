/**
 * Menu Catalog render kartu produk dan empty state.
 */
(function () {
    'use strict';

    const mod = {
    renderCatalog(data) {
        this.setupCatalogScroll();
        const container = document.getElementById("menu-catalog-scroll-container");
        const prevScroll = container ? container.scrollTop : 0;
        const grid = document.getElementById("menu-catalog-grid");
        if (!grid) return;

        if (!data || data.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center py-20 text-neutral-500">
                    <div class="w-12 h-12 rounded-xl bg-[#141414] border border-[#222] flex items-center justify-center text-neutral-500 mb-3">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                    </div>
                    <p class="text-xs lg:text-sm xl:text-base font-bold text-neutral-300">Belum ada menu di katalog</p>
                    <p class="text-[10px] lg:text-xs xl:text-sm text-neutral-500 mt-1">Klik 'Tambah Menu' untuk membuat makanan/minuman baru</p>
                </div>`;
            return;
        }

        const isKasir = window.App && App.user && App.user.role === 'kasir';

        grid.innerHTML = data.map(m => {
            const isUnlimited = m.stok < 0;
            const isOutOfStock = !isUnlimited && m.stok <= 0;
            const stokText = isUnlimited ? 'Unlimited' : `Stok: ${m.stok}`;
            const stokColor = isUnlimited ? 'text-emerald-400 font-bold' : (m.stok < 5 ? 'text-amber-400 font-bold' : 'text-neutral-400 font-semibold');

            const cartItem = this.cart.find(c => c.menu.id === m.id);
            const inCartQty = cartItem ? cartItem.jumlah : 0;

            const resolvedImg = m.gambar_path && window.API ? API.resolveMediaUrl(m.gambar_path) : (m.gambar_path || '');
            const imgHtml = resolvedImg 
                ? `<div class="w-full aspect-[4/3] rounded-lg overflow-hidden border border-[#1f1f1f] bg-[#0c0c0c] relative">
                     <img src="${Utils.escapeHtml(resolvedImg)}" alt="${Utils.escapeHtml(m.nama)}" class="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300" loading="lazy">
                     <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/90 border border-[#2a2a2a] ${stokColor} rounded text-[9px] font-mono shadow">${stokText}</span>
                   </div>`
                : `<div class="w-full aspect-[4/3] rounded-lg border border-[#1f1f1f] bg-[#090909] flex flex-col items-center justify-center text-neutral-600 relative">
                     <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path>
                     </svg>
                     <span class="text-[9px] text-neutral-600 mt-1 font-medium">No Image</span>
                     <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/90 border border-[#2a2a2a] ${stokColor} rounded text-[9px] font-mono shadow">${stokText}</span>
                   </div>`;

            const escapedName = (m.nama || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

            const cardBorderClass = (isOutOfStock && inCartQty === 0)
                ? 'bg-[#0e0a08] border-amber-900/40 hover:border-amber-600/60 hover:bg-[#140e0a] cursor-pointer select-none active:scale-[0.98]'
                : inCartQty > 0
                    ? 'bg-[#08130d] border-emerald-500/60 shadow-[0_0_12px_rgba(16,185,129,0.12)] cursor-pointer active:scale-[0.98]'
                    : 'bg-[#0c0c0c] border-[#1c1c1c] hover:border-[#2a2a2a] hover:bg-[#0f0f0f] cursor-pointer active:scale-[0.98]';

            const cardClickAction = isOutOfStock
                ? ` data-on-click="Menu.showRestockModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}'`
                : ` data-on-click="Menu.addToCart" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}'`;
            const cardContextMenuAction = (isOutOfStock && inCartQty === 0) ? '' : `data-on-contextmenu="Menu.decrementCart" data-on-contextmenu-args="[${m.id}]" data-on-contextmenu-prevent`;

            const inCartBadge = inCartQty > 0 ? `
                <div class="absolute top-2 left-2 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-black text-[9px] sm:text-[10px] font-mono font-bold shadow-md select-none" title="Klik kiri tambah, klik kanan kurangi">
                    <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
                    <span>x${inCartQty} di Keranjang</span>
                </div>
            ` : '';

            const previewBtn = resolvedImg ? `
                <div class="lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <button type="button"  data-on-click="Menu.openLightbox" data-on-click-args='${JSON.stringify([resolvedImg, escapedName, Utils.formatRupiah(m.harga)]).split("'").join("&#39;")}' data-on-click-stop class="p-1 rounded bg-black/80 hover:bg-neutral-800 text-neutral-200 hover:text-white border border-[#2a2a2a] transition-all shadow flex items-center gap-1 text-[10px]" title="Lihat Fullscreen">
                        <svg class="w-3 h-3 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                    </button>
                </div>
            ` : '';

            const adminDesktopActions = isKasir ? (isUnlimited ? '' : `
                <div class="hidden lg:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button type="button"  data-on-click="Menu.showRestockModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop class="p-1 rounded bg-black/85 hover:bg-emerald-950 text-neutral-300 hover:text-emerald-400 border border-[#2a2a2a] hover:border-emerald-800 transition-colors shadow" title="Tambah Stok (Restock)">
                        <svg class="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                    </button>
                </div>
            `) : `
                <div class="hidden lg:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity remote-hide-action">
                    ${isUnlimited ? '' : `
                    <button type="button"  data-on-click="Menu.showRestockModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop class="p-1 rounded bg-black/85 hover:bg-emerald-950 text-neutral-300 hover:text-emerald-400 border border-[#2a2a2a] hover:border-emerald-800 transition-colors shadow" title="Tambah Stok (Restock)">
                        <svg class="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                    </button>`}
                    <button type="button"  data-on-click="Menu.showEditModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop class="p-1 rounded bg-black/85 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-[#2a2a2a] transition-colors shadow" title="Edit Menu">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                    </button>
                    <button type="button"  data-on-click="Menu.deleteItem" data-on-click-args='${JSON.stringify([m.id, escapedName]).split("'").join("&#39;")}' data-on-click-stop class="p-1 rounded bg-black/85 hover:bg-amber-950 text-neutral-300 hover:text-amber-400 border border-[#2a2a2a] hover:border-amber-800 transition-colors shadow" title="Arsipkan Menu">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                    </button>
                </div>
            `;

            const adminMobileActions = isKasir ? '' : `
                <button type="button"  data-on-click="Menu.showMobileActions" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop 
                    class="w-6 h-6 rounded-md bg-[#161616] hover:bg-[#222] border border-[#2c2c2c] text-neutral-400 hover:text-neutral-200 flex items-center justify-center shadow shrink-0 lg:hidden remote-hide-action active:scale-90 transition-transform mt-0.5" 
                    title="Kelola Menu">
                    <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
                    </svg>
                </button>
            `;

            return `
                <div ${cardClickAction} ${cardContextMenuAction} class="${cardBorderClass} border transition-all rounded-xl p-2 sm:p-2.5 flex flex-col justify-between group relative select-none" title="${escapedName} (Klik Kiri: Tambah | Klik Kanan: Kurangi)">
                    ${inCartBadge}
                    <div class="absolute top-2 right-2 z-10 flex items-center gap-1">
                        ${previewBtn}
                        ${adminDesktopActions}
                    </div>

                    <div class="space-y-1.5 sm:space-y-2">
                        ${imgHtml}
                        <div class="flex items-start justify-between gap-1.5 min-w-0">
                            <h4 class="text-xs font-bold text-neutral-100 line-clamp-2 leading-snug flex-1 min-w-0" title="${escapedName}">${Utils.escapeHtml(m.nama)}</h4>
                            ${adminMobileActions}
                        </div>
                    </div>
                    
                    <!-- Bottom Row: Price & Action Stepper -->
                    <div class="mt-2 pt-1.5 border-t border-[#181818] flex items-center justify-between gap-1">
                        <span class="text-xs font-bold font-mono text-neutral-200 tabular-nums">${Utils.formatRupiah(m.harga)}</span>
                        ${inCartQty > 0 ? `
                            <!-- Mobile & Desktop Stepper: Direct +/- touch targets -->
                            <div class="flex items-center gap-1 bg-[#141414] border border-emerald-500/50 rounded p-0.5 shadow-sm shrink-0"  data-on-click="DOM.noop" data-on-click-stop>
                                <button type="button"  data-on-click="Menu.decrementCart" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop class="w-5 h-5 rounded bg-[#1e1e1e] hover:bg-red-500/20 text-neutral-300 hover:text-red-400 flex items-center justify-center font-bold text-xs transition-colors active:scale-95" title="Kurangi (Klik Kanan di card)">-</button>
                                <span class="px-1 text-[10px] font-mono font-bold text-emerald-400 tabular-nums">${inCartQty}</span>
                                <button type="button" ${isOutOfStock ? 'disabled' : ` data-on-click="Menu.addToCart" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop`} class="w-5 h-5 rounded ${isOutOfStock ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-400 text-black active:scale-95'} flex items-center justify-center font-bold text-xs transition-colors" title="${isOutOfStock ? 'Stok habis' : 'Tambah (Klik Kiri di card)'}">+</button>
                            </div>
                        ` : isOutOfStock ? `
                            <button type="button"  data-on-click="Menu.showRestockModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}' data-on-click-stop
                                class="px-2 py-0.5 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-700/60 text-amber-300 hover:text-amber-200 font-bold text-[10px] sm:text-xs flex items-center gap-1 shadow-sm transition-all hover:scale-105 active:scale-95"
                                title="Stok habis, klik untuk tambah stok (Restock)">
                                <svg class="w-3 h-3 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                                <span>Restock</span>
                            </button>
                        ` : `
                            <button type="button" class="px-2 py-0.5 rounded bg-neutral-100 hover:bg-white text-black font-bold text-[10px] transition-colors shadow flex items-center gap-1 shrink-0">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                                <span>Tambah</span>
                            </button>
                        `}
                    </div>
                </div>`;
        }).join('');

        if (container && prevScroll > 0) {
            container.scrollTop = prevScroll;
        }
    },
    };

    window.__TM_MenuCatalogRender = mod;
})();
