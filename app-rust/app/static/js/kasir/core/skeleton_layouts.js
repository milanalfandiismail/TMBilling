// app/static/js/kasir/core/skeleton_layouts.js
const SkeletonLayouts = {
    /**
     * Generator Skeleton Grid Manajemen Unit PC (Single Group, Adaptive Cards)
     * @param {number} cards Jumlah kartu PC (default: 8)
     */
    pcManagementGrid(cards = 8) {
        const count = typeof cards === 'number' && cards > 0 ? cards : 8;
        let cardsHtml = '';
        for (let c = 0; c < count; c++) {
            cardsHtml += `
                <div class="bg-[#0c0c0c] border border-[#262626] rounded p-2.5 sm:p-3 2xl:p-3.5 relative flex flex-col justify-between min-h-[82px] sm:min-h-[88px] 2xl:min-h-[98px]">
                    <div class="flex items-center justify-between gap-1.5">
                        <div class="flex items-center gap-1.5 flex-1">
                            <div class="w-3.5 h-3.5 bg-[#262626] rounded shrink-0"></div>
                            <div class="h-3.5 2xl:h-4 bg-[#262626] rounded w-16 sm:w-20"></div>
                        </div>
                        <div class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full bg-[#262626] shrink-0"></div>
                    </div>
                    <div class="flex items-center justify-between gap-1.5 my-1">
                        <div class="h-2.5 2xl:h-3 bg-[#1e1e1e] rounded w-20"></div>
                        <div class="flex xl:hidden items-center gap-1">
                            <div class="w-4 h-4 rounded bg-[#1a1a1a]"></div>
                            <div class="w-4 h-4 rounded bg-[#1a1a1a]"></div>
                        </div>
                    </div>
                    <div class="flex items-center justify-start mt-auto">
                        <div class="h-3.5 2xl:h-4 bg-[#202020] rounded w-16"></div>
                    </div>
                </div>
            `;
        }
        return `
            <div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-2.5 2xl:gap-3">
                ${cardsHtml}
            </div>
        `;
    },

    /**
     * Generator Skeleton Bracket Turnamen
     */
    tournamentBracket() {
        return `
            <div class="p-6 space-y-6">
                <div class="flex gap-4 border-b border-[#1c1c1c] pb-3">
                    <div class="h-8 w-24 bg-[#202020] rounded-lg"></div>
                    <div class="h-8 w-24 bg-[#1a1a1a] rounded-lg"></div>
                    <div class="h-8 w-24 bg-[#1a1a1a] rounded-lg"></div>
                </div>
                <div class="grid grid-cols-3 gap-6">
                    <div class="space-y-4">
                        <div class="h-4 bg-[#262626] rounded w-20 mb-2"></div>
                        <div class="h-16 bg-[#141414] border border-[#1c1c1c] rounded-lg"></div>
                        <div class="h-16 bg-[#141414] border border-[#1c1c1c] rounded-lg"></div>
                    </div>
                    <div class="space-y-4 flex flex-col justify-center">
                        <div class="h-4 bg-[#262626] rounded w-20 mb-2"></div>
                        <div class="h-16 bg-[#141414] border border-[#1c1c1c] rounded-lg"></div>
                    </div>
                    <div class="space-y-4 flex flex-col justify-center">
                        <div class="h-4 bg-[#262626] rounded w-20 mb-2"></div>
                        <div class="h-20 bg-[#161616] border border-amber-500/20 rounded-lg"></div>
                    </div>
                </div>
            </div>
        `;
    },
};
