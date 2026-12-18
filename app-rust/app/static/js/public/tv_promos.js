(function () {
    window.__TM_TVParts = window.__TM_TVParts || {};
    window.__TM_TVParts.promos = {
    renderPromos() {
        const container = document.getElementById('dynamic-promos-container');
        if (!container) return;

        const promos = this.data.promos || [];
        if (promos.length === 0) {
            container.innerHTML = `
                <div id="slide-promos-empty" class="w-full h-full flex flex-col justify-start absolute inset-0 slide-fade-enter hidden">
                    <div class="mb-6">
                        <h2 class="text-xl font-extrabold text-neutral-300 uppercase tracking-wider">🎟️ Daftar Paket Billing</h2>
                    </div>
                    <div class="flex-1 flex items-center justify-center text-neutral-500 py-12">Tidak ada paket aktif</div>
                </div>
            `;
            return;
        }

        // Group packages
        const groupsMap = {};
        promos.forEach(p => {
            const g = p.grup || 'Reguler';
            if (!groupsMap[g]) groupsMap[g] = [];
            groupsMap[g].push(p);
        });

        const groupsList = Object.keys(groupsMap).sort();
        const isCurrentActive = (id) => this.activeSlides[this.currentSlideIndex] === id;

        // Generate HTML for each group slide
        container.innerHTML = groupsList.map(g => {
            const slideId = `slide-promos-${g.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
            const groupPackages = groupsMap[g];
            const groupColor = (this.data && this.data.grup_meta && this.data.grup_meta[g] && this.data.grup_meta[g].warna) || '#3b82f6';

            const cardsHtml = groupPackages.map(p => {
                const priceFormatted = new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'IDR',
                    maximumFractionDigits: 0
                }).format(p.harga);

                const hours = Math.floor(p.durasi_menit / 60);
                const durationText = hours > 0 ? `${hours} Jam` : `${p.durasi_menit} Menit`;

                return `
                    <div class="bg-neutral-950/40 border border-neutral-900 rounded-2xl p-6 flex flex-col justify-between h-44 hover:border-neutral-800 transition-all" style="border-color: ${groupColor}25;">
                        <div>
                            <span class="text-[10px] font-black uppercase tracking-wider" style="color: ${groupColor};">${p.grup || 'Reguler'}</span>
                            <h3 class="text-base font-black text-neutral-100 mt-1 line-clamp-2">${escapeTv(p.nama)}</h3>
                        </div>
                        <div class="border-t border-neutral-900/50 pt-4 flex justify-between items-end">
                            <div>
                                <p class="text-[9px] text-neutral-500 uppercase font-bold tracking-wider">Durasi</p>
                                <p class="text-sm font-black text-neutral-300 mt-0.5">${durationText}</p>
                            </div>
                            <div class="text-right">
                                <p class="text-[9px] text-neutral-500 uppercase font-bold tracking-wider">Harga</p>
                                <p class="text-base font-black text-neutral-100 mt-0.5 mono" style="color: ${groupColor};">${priceFormatted}</p>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            const visibilityClass = isCurrentActive(slideId) ? 'slide-fade-active' : 'hidden';

            return `
                <div id="${slideId}" class="w-full h-full flex flex-col justify-start absolute inset-0 slide-fade-enter ${visibilityClass}">
                    <div class="mb-6">
                        <h2 class="text-xl font-extrabold text-neutral-300 uppercase tracking-wider flex items-center gap-3">
                            🎟️ Daftar Paket Billing - ${g.toUpperCase()}
                        </h2>
                        <p class="text-xs text-neutral-500 mt-1 font-medium">Beli paket billing di kasir untuk harga lebih hemat</p>
                    </div>
                    <div class="flex-1 overflow-hidden min-h-0">
                        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6 h-full overflow-y-auto hide-scrollbar content-start pb-6">
                            ${cardsHtml}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    };
})();
