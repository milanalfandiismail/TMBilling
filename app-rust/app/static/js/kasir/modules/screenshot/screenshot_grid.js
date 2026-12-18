// app/static/js/kasir/modules/screenshot/screenshot_grid.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    openLightbox(url, pcKode) {
        if (!url) return;
        const lightbox = document.getElementById('screenshot-lightbox');
        const img = document.getElementById('lightbox-img');
        const title = document.getElementById('lightbox-title');
        if (!lightbox || !img) return;

        img.src = `${url}?t=${new Date().getTime()}`;
        if (title) title.textContent = pcKode;
        lightbox.classList.remove('hidden');
        lightbox.classList.add('flex');
    },

    closeLightbox() {
        const lightbox = document.getElementById('screenshot-lightbox');
        if (lightbox) {
            lightbox.classList.add('hidden');
            lightbox.classList.remove('flex');
        }
    },
    renderGrid() {
        let data = this.cachedData || [];

        // 1. Filter per grup aktif
        if (this.currentGrupId) {
            data = data.filter(pc => Number(pc.pc_grup_id) === Number(this.currentGrupId));
        }

        // 2. Filter status screenshot
        if (this.filterStatus === 'has_screenshot') {
            data = data.filter(pc => Boolean(pc.screenshot_url));
        } else if (this.filterStatus === 'no_screenshot') {
            data = data.filter(pc => !pc.screenshot_url);
        }

        // 3. Filter query pencarian
        if (this.searchQuery) {
            data = data.filter(pc => (pc.pc_kode || '').toLowerCase().includes(this.searchQuery));
        }

        // 4. Urutkan berdasarkan kode PC (alami)
        data.sort((a, b) => {
            return (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        const container = document.getElementById('screenshot-grid');
        if (!container) return;

        if (!data || data.length === 0) {
            container.innerHTML = `<div class="col-span-full text-center py-12 text-neutral-500 bg-[#080808] border border-dashed border-[#1c1c1c] rounded-xl text-xs sm:text-sm">Tidak ada PC aktif di grup ini</div>`;
            return;
        }

        container.innerHTML = data.map(pc => {
            const hasImage = Boolean(pc.screenshot_url);
            const resolvedUrl = hasImage && window.API ? API.resolveMediaUrl(pc.screenshot_url) : (pc.screenshot_url || '');
            const imageUrl = hasImage ? `${resolvedUrl}?t=${new Date().getTime()}` : '';
            const timeInfo = this._formatScreenshotTime(pc.screenshot_time, pc.mtime, pc.screenshot_time_display);

            return `
                <div class="screenshot-card w-full h-full flex flex-col bg-[#121212] border border-[#1c1c1c] hover:border-[#2a2a2a] rounded-lg overflow-hidden transition-all shadow-sm" data-pcid="${pc.pc_id}">
                    <div class="flex-1 flex flex-col">
                        <div class="p-1.5 px-2 border-b border-[#1c1c1c] flex justify-between items-center bg-[#171717]">
                            <div class="font-bold text-neutral-200 text-xs tracking-tight truncate">${Utils.escapeHtml(pc.pc_kode)}</div>
                            <button  data-on-click="Screenshot.triggerSingle" data-on-click-args='${JSON.stringify([pc.pc_id]).split("'").join("&#39;")}' class="text-neutral-400 hover:text-white p-0.5 rounded hover:bg-[#222] transition-colors shrink-0" title="Ambil Ulang Screenshot">
                                <svg class="w-3 h-3 2xl:w-3.5 2xl:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path></svg>
                            </button>
                        </div>
                        
                        <div class="screenshot-img-container relative w-full aspect-video bg-black flex flex-col items-center justify-center group cursor-pointer"  data-on-click="Screenshot.openLightbox" data-on-click-args='${JSON.stringify([hasImage ? resolvedUrl : '', pc.pc_kode]).split("'").join("&#39;")}'>
                        ${hasImage
                    ? `<img src="${imageUrl}" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity" alt="Screenshot ${Utils.escapeHtml(pc.pc_kode)}">
                       <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                           <svg class="w-5 h-5 text-white drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                       </div>`
                    : `<div class="text-neutral-600 flex flex-col items-center gap-1 p-2 text-center select-none">
                           <svg class="w-5 h-5 text-neutral-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                           <span class="text-[10px] text-neutral-500 font-medium">Belum ada screenshot</span>
                       </div>`
                }
                        </div>
                    </div>
                    
                    <div class="screenshot-footer px-2 py-1 min-h-[26px] text-[10px] 2xl:text-[11px] text-neutral-400 flex justify-between items-center bg-[#0c0c0c] border-t border-[#1c1c1c] mt-auto" title="${Utils.escapeHtml(timeInfo.full)}">
                        <span class="flex items-center text-neutral-500 shrink-0" title="Tangkapan Layar">
                            <svg class="w-3 h-3 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        </span>
                        <span class="screenshot-update-time font-mono font-medium text-neutral-300 text-[10px] 2xl:text-[11px] truncate ml-auto text-right">${Utils.escapeHtml(timeInfo.display)}</span>
                    </div>
                </div>
            `;
        }).join('');
    }
    });
})();
