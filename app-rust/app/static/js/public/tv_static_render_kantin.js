(function () {
    window.__TM_TVStaticRenderParts = window.__TM_TVStaticRenderParts || {};
    window.__TM_TVStaticRenderParts.kantin = {
    // ==========================================
    // 🍔 KANTIN & F&B (Independent Cycling)
    // ==========================================
    handleKantinCycling() {
        const pageBadge = document.getElementById('kantin-page-badge');
        const isCyclingNeeded = this.kantinPlaylist.length > 1;

        if (!isCyclingNeeded) {
            // Statis Total: Hentikan timer jika ada, sembunyikan badge paginasi
            if (this.kantinTimer) {
                clearInterval(this.kantinTimer);
                this.kantinTimer = null;
            }
            if (pageBadge) pageBadge.classList.add('hidden');
            this.renderKantinPage(0);
        } else {
            // Auto-Cycling: Tampilkan badge paginasi dan jalankan timer 7 detik jika belum jalan
            if (pageBadge) pageBadge.classList.remove('hidden');
            this.renderKantinPage(this.currentKantinIndex);

            if (!this.kantinTimer) {
                this.kantinTimer = setInterval(() => {
                    this.currentKantinIndex = (this.currentKantinIndex + 1) % this.kantinPlaylist.length;
                    this.renderKantinPage(this.currentKantinIndex, true);
                }, 7000);
            }
        }
    },

    renderKantinPage(pageIndex, withFade = false) {
        const container = document.getElementById('kantin-menu-list');
        const pageBadge = document.getElementById('kantin-page-badge');
        if (!container) return;

        if (this.kantinPlaylist.length === 0) {
            container.innerHTML = '<div class="flex items-center justify-center h-full text-neutral-500 py-8 text-xs font-medium">Menu kantin belum tersedia</div>';
            return;
        }

        const page = this.kantinPlaylist[pageIndex] || this.kantinPlaylist[0];
        const config = this.getBatchConfig();

        const headerTitle = document.getElementById('kantin-header-title');
        if (headerTitle) {
            headerTitle.innerText = 'Kantin & F&B';
        }

        if (pageBadge) {
            if (page.totalPages > 1) {
                pageBadge.innerText = `Hal ${page.pageIndex}/${page.totalPages}`;
                pageBadge.classList.remove('hidden');
            } else {
                pageBadge.classList.add('hidden');
            }
        }

        const renderHtml = () => {
            const isSingleCol = config.kantinCols === 'grid-cols-1';
            const containerClass = isSingleCol 
                ? 'flex flex-col gap-2 content-start overflow-hidden' 
                : `grid ${config.kantinCols} gap-2 content-start overflow-hidden`;

            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            container.innerHTML = `
                <div class="${containerClass}">
                    ${page.items.map(item => {
                        const priceFormatted = new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            maximumFractionDigits: 0
                        }).format(item.harga);

                        const isOutOfStock = item.stok === 0;
                        const stockText = item.stok < 0 ? 'Ready' : (isOutOfStock ? 'Habis' : `Stok ${item.stok}`);
                        const stockClass = isOutOfStock ? 'text-rose-400 font-bold' : 'text-neutral-400';

                        // Batasi nama menu maksimal 20 huruf agar selalu 1 baris rapi
                        const displayName = (item.nama && item.nama.length > 20) 
                            ? item.nama.substring(0, 20).trim() + '...' 
                            : (item.nama || '');

                        return `
                            <div class="h-14 bg-neutral-900/50 border border-neutral-800/80 rounded-xl px-3.5 py-2 flex items-center gap-2.5 shadow-sm transition-all hover:border-neutral-700">
                                ${item.gambar_path ? `
                                    <img src="${tvEsc(item.gambar_path)}" class="w-8 h-8 rounded-lg object-cover border border-neutral-800 shrink-0" data-on-error="sembunyikanGambar" data-on-error-el>
                                ` : `
                                    <div class="w-8 h-8 rounded-lg bg-neutral-800/80 flex items-center justify-center text-sm shrink-0">🍔</div>
                                `}
                                <div class="min-w-0 flex-1 flex flex-col justify-center pt-0.5">
                                    <h4 class="text-xs sm:text-sm font-black text-neutral-100 leading-snug truncate" title="${tvEsc(item.nama)}">${tvEsc(displayName)}</h4>
                                    <div class="flex items-center justify-between gap-2 mt-1">
                                        <span class="text-[10px] ${stockClass} leading-none font-semibold whitespace-nowrap">${stockText}</span>
                                        <span class="text-xs sm:text-sm font-black text-amber-300 mono leading-none whitespace-nowrap shrink-0">${priceFormatted}</span>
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
