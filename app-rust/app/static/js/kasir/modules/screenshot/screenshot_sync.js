// app/static/js/kasir/modules/screenshot/screenshot_sync.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    syncDelta(newData, oldData) {
        const oldMap = new Map(oldData.map(p => [p.pc_id, p]));

        newData.forEach(pc => {
            const oldPc = oldMap.get(pc.pc_id);
            const cardEl = document.querySelector(`.screenshot-card[data-pcid="${pc.pc_id}"]`);
            if (!cardEl) return;

            const timeChanged = !oldPc || oldPc.screenshot_time !== pc.screenshot_time || oldPc.screenshot_time_display !== pc.screenshot_time_display;
            const urlChanged = !oldPc || oldPc.screenshot_url !== pc.screenshot_url;

            if (timeChanged || urlChanged) {
                // Update waktu update
                const timeEl = cardEl.querySelector('.screenshot-update-time');
                if (timeEl) {
                    const timeInfo = this._formatScreenshotTime(pc.screenshot_time, pc.mtime, pc.screenshot_time_display);
                    timeEl.textContent = timeInfo.display;
                    const footerEl = cardEl.querySelector('.screenshot-footer') || timeEl.parentElement;
                    if (footerEl) {
                        footerEl.title = timeInfo.full;
                    }
                }

                // Update container preview gambar tanpa flicker pada PC lain
                const imgContainer = cardEl.querySelector('.screenshot-img-container');
                if (imgContainer) {
                    const hasImage = Boolean(pc.screenshot_url);
                    const resolvedUrl = hasImage && window.API ? API.resolveMediaUrl(pc.screenshot_url) : (pc.screenshot_url || '');

                    if (hasImage) {
                        const existingImg = imgContainer.querySelector('img');
                        if (existingImg) {
                            existingImg.src = `${resolvedUrl}?t=${new Date().getTime()}`;
                        } else {
                            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                            imgContainer.innerHTML = `
                                <img src="${resolvedUrl}?t=${new Date().getTime()}" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity" alt="Screenshot ${Utils.escapeHtml(pc.pc_kode)}">
                                <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                                    <svg class="w-5 h-5 text-white drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                                </div>
                            `;
                        }
                    } else {
                        imgContainer.innerHTML = `
                            <div class="text-neutral-600 flex flex-col items-center gap-1 p-2 text-center select-none">
                                <svg class="w-5 h-5 text-neutral-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                <span class="text-[10px] text-neutral-500 font-medium">Belum ada screenshot</span>
                            </div>
                        `;
                    }
                    imgContainer.onclick = () => Screenshot.openLightbox(hasImage ? resolvedUrl : '', pc.pc_kode);
                }
            }
        });
    },
    });
})();
