(function () {
    window.__TM_TVStaticRenderParts = window.__TM_TVStaticRenderParts || {};
    window.__TM_TVStaticRenderParts.promo = {
    renderPromoPage(pageIndex, withFade = false) {
        const container = document.getElementById('promo-groups-row');
        const headerTitle = document.getElementById('promo-header-title');
        const pageBadge = document.getElementById('promo-page-badge');
        if (!container) return;

        if (this.promoPlaylist.length === 0) {
            container.innerHTML = '<div class="flex items-center justify-center h-full text-neutral-500 py-8 text-xs font-medium">Tidak ada paket billing aktif</div>';
            return;
        }

        const page = this.promoPlaylist[pageIndex] || this.promoPlaylist[0];
        const config = this.getBatchConfig();

        // Update header & badge
        if (headerTitle) {
            headerTitle.innerText = `Paket ${page.groupName.toUpperCase()}`;
        }
        if (pageBadge) {
            if (page.totalPages > 1) {
                pageBadge.innerText = `Hal ${page.pageIndex}/${page.totalPages}`;
                pageBadge.style.color = page.groupColor;
                pageBadge.style.borderColor = `${page.groupColor}40`;
                pageBadge.style.backgroundColor = `${page.groupColor}15`;
                pageBadge.classList.remove('hidden');
            } else {
                pageBadge.classList.add('hidden');
            }
        }

        const renderHtml = () => {
            const isSingleCol = config.promoCols === 'grid-cols-1';
            const containerClass = isSingleCol 
                ? 'flex flex-col gap-2 content-start overflow-hidden' 
                : `grid ${config.promoCols} gap-2 content-start overflow-hidden`;

            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            container.innerHTML = `
                <div class="${containerClass}">
                    ${page.items.map(p => {
                        const priceFormatted = new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            maximumFractionDigits: 0
                        }).format(p.harga);

                        const hours = Math.floor(p.durasi_menit / 60);
                        const durationText = hours > 0 
                            ? (p.durasi_menit % 60 > 0 ? `${hours}j ${p.durasi_menit % 60}m` : `${hours} Jam`)
                            : `${p.durasi_menit} Menit`;

                        // Batasi nama paket maksimal 20 huruf agar selalu 1 baris rapi
                        const displayName = (p.nama && p.nama.length > 20) 
                            ? p.nama.substring(0, 20).trim() + '...' 
                            : (p.nama || '');

                        return `
                            <div class="h-14 bg-neutral-900/50 border border-neutral-800/80 rounded-xl px-3.5 py-2 flex items-center gap-2.5 shadow-sm transition-all hover:border-neutral-700">
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0" style="background-color: ${tvEsc(page.groupColor)}15; border: 1px solid ${tvEsc(page.groupColor)}35;">
                                    ⏱️
                                </div>
                                <div class="min-w-0 flex-1 flex flex-col justify-center pt-0.5">
                                    <h4 class="text-xs sm:text-sm font-black text-neutral-100 leading-snug truncate" title="${tvEsc(p.nama)}">${tvEsc(displayName)}</h4>
                                    <div class="flex items-center justify-between gap-2 mt-1">
                                        <span class="text-[10px] text-neutral-400 leading-none font-semibold uppercase tracking-wider whitespace-nowrap">${durationText}</span>
                                        <span class="text-xs sm:text-sm font-black mono text-emerald-400 leading-none whitespace-nowrap shrink-0">${priceFormatted}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        };

        if (withFade) {
            container.classList.add('opacity-0');
            setTimeout(() => {
                renderHtml();
                container.classList.remove('opacity-0');
            }, 150);
        } else {
            renderHtml();
        }
    }
    };
})();
