// app/static/js/kasir/core/skeleton_cards.js
const SkeletonCards = {
    /**
     * Generator Skeleton Kartu PC untuk Dashboard Grid
     * @param {number} count Jumlah kartu skeleton yang ingin ditampilkan
     */
    pcCards(count = 12) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="skeleton-pc-card bg-[#141414] border border-transparent rounded-xl p-2 lg:p-2 xl:p-2.5 2xl:p-3 min-h-[96px] lg:min-h-[102px] xl:min-h-[108px] 2xl:min-h-[120px] flex flex-col justify-between select-none">
                    <!-- Row 1: PC Code & Status Dot -->
                    <div class="flex items-center justify-between gap-2">
                        <div class="h-3.5 bg-[#262626] rounded w-12"></div>
                        <div class="w-2 h-2 rounded-full bg-[#262626]"></div>
                    </div>
                    <!-- Row 2: Active App / Status -->
                    <div class="h-2.5 bg-[#202020] rounded w-20 mt-1"></div>
                    <!-- Row 3: Timer -->
                    <div class="h-4 bg-[#262626] rounded w-16 my-1"></div>
                    <!-- Row 4: Member / User -->
                    <div class="h-2.5 bg-[#202020] rounded w-14"></div>
                </div>
            `;
        }
        return `
            <div class="grid gap-2 grid-cols-2 md:grid-cols-4 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 auto-rows-fr p-1">
                ${html}
            </div>
        `;
    },

    /**
     * Generator Skeleton Menu/Kantin F&B Cards
     * Menghasilkan elemen kartu individual (child elements) tanpa pembungkus grid luar,
     * sehingga langsung mewarisi layout grid responsif #menu-catalog-grid (2 col di lg, 4 col di xl/2xl).
     * @param {number} count Jumlah kartu menu
     */
    menuCards(count = 8) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-xl p-2 sm:p-2.5 flex flex-col justify-between min-h-[220px]">
                    <div class="w-full aspect-[4/3] rounded-lg border border-[#1f1f1f] bg-[#161616] mb-2 flex items-center justify-center">
                        <svg class="w-6 h-6 text-[#262626]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                    </div>
                    <div class="space-y-1 flex-1">
                        <div class="h-3 bg-[#262626] rounded w-3/4"></div>
                        <div class="h-2.5 bg-[#1e1e1e] rounded w-1/2"></div>
                    </div>
                    <div class="pt-1.5 mt-1.5 border-t border-[#181818] flex items-center justify-between">
                        <div class="h-3 bg-[#262626] rounded w-14"></div>
                    </div>
                    <div class="mt-2 h-6 bg-[#202020] rounded w-full"></div>
                </div>
            `;
        }
        return html;
    },

    /**
     * Generator Skeleton Kartu Pemulihan Mati Lampu (Blackout)
     * @param {number} count Jumlah kartu blackout (default 4)
     */
    blackoutCards(count = 4) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="bg-[#0c0c0c] border border-[#262626] rounded p-4 relative">
                    <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded bg-[#171717] border border-[#262626] shrink-0"></div>
                        <div class="flex-1 min-w-0 space-y-2">
                            <div class="flex items-center gap-2 mb-1">
                                <div class="h-4 bg-[#202020] rounded w-14"></div>
                                <div class="h-4 bg-[#262626] rounded w-24"></div>
                            </div>
                            <div class="flex items-center gap-3">
                                <div class="h-3 bg-[#262626] rounded w-12"></div>
                                <div class="h-3 bg-[#1e1e1e] rounded w-16"></div>
                                <div class="h-3 bg-[#1e1e1e] rounded w-20"></div>
                                <div class="h-3 bg-[#262626] rounded w-20"></div>
                            </div>
                        </div>
                    </div>
                    <div class="mt-3 pt-3 border-t border-[#1c1c1c] flex justify-end gap-2">
                        <div class="h-7 bg-[#1c1c1c] rounded w-28"></div>
                        <div class="h-7 bg-[#1c1c1c] rounded w-16"></div>
                    </div>
                </div>
            `;
        }
        return `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${html}</div>`;
    },

    /**
     * Generator Skeleton Daftar Turnamen
     * Menghasilkan elemen kartu individual (child elements) tanpa wrapper luar,
     * sehingga mewarisi responsivitas grid #tournaments-grid (2 col di lg, 3 col di xl/2xl).
     * @param {number} count Jumlah kartu turnamen
     */
    tournamentCards(count = 6) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl p-5 flex flex-col justify-between h-[180px]">
                    <div class="space-y-2">
                        <div class="flex justify-between items-center">
                            <div class="h-4 bg-[#262626] rounded w-36"></div>
                            <div class="h-5 w-16 bg-[#202020] rounded-full"></div>
                        </div>
                        <div class="h-2.5 bg-[#181818] rounded w-full"></div>
                        <div class="h-2.5 bg-[#181818] rounded w-2/3"></div>
                    </div>
                    <div class="flex justify-between items-center pt-3 border-t border-[#1c1c1c]">
                        <div class="h-3 bg-[#202020] rounded w-20"></div>
                        <div class="h-7 w-28 bg-[#262626] rounded-lg"></div>
                    </div>
                </div>
            `;
        }
        return html;
    },
};
