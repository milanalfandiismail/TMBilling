// app/static/js/kasir/core/skeleton_reports_lists.js
(function () {
    const parts = window.__TM_SkeletonReportsParts = window.__TM_SkeletonReportsParts || {};
    Object.assign(parts, {
    /**
     * Generator Skeleton Screenshot PC Cards
     * Menghasilkan elemen kartu individual (child elements) tanpa pembungkus grid luar,
     * sehingga langsung mewarisi layout grid responsif #screenshot-grid (3 col di lg, 4 col di xl/2xl).
     * @param {number} count Jumlah kartu screenshot
     */
    screenshotCards(count = 16) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="screenshot-card w-full h-full flex flex-col bg-[#121212] border border-[#1c1c1c] rounded-lg overflow-hidden">
                    <div class="p-1.5 px-2 border-b border-[#1c1c1c] flex justify-between items-center bg-[#171717]">
                        <div class="h-3 bg-[#262626] rounded w-12"></div>
                        <div class="h-4 w-4 bg-[#202020] rounded"></div>
                    </div>
                    <div class="relative w-full aspect-video bg-black flex flex-col items-center justify-center p-2">
                        <div class="w-6 h-6 rounded-full bg-[#1c1c1c] flex items-center justify-center">
                            <svg class="w-3.5 h-3.5 text-[#2a2a2a]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        </div>
                    </div>
                    <div class="px-2 py-1 text-[10px] flex justify-between items-center bg-[#0c0c0c] border-t border-[#1c1c1c] mt-auto">
                        <div class="h-2 bg-[#202020] rounded w-8"></div>
                        <div class="h-2 bg-[#262626] rounded w-14"></div>
                    </div>
                </div>
            `;
        }
        return html;
    },

    /**
     * Generator Skeleton List Catatan
     * @param {number} count Jumlah catatan
     */
    notesList(count = 5) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="p-3 bg-[#111] border border-[#1c1c1c] rounded-lg space-y-2">
                    <div class="flex justify-between items-center">
                        <div class="h-3.5 bg-[#262626] rounded w-32"></div>
                        <div class="h-2.5 bg-[#1e1e1e] rounded w-12"></div>
                    </div>
                    <div class="h-2.5 bg-[#1a1a1a] rounded w-3/4"></div>
                </div>
            `;
        }
        return `<div class="space-y-2 p-2">${html}</div>`;
    },

    /**
     * Generator Skeleton Riwayat Struk
     * @param {number} count Jumlah item struk
     */
    strukList(count = 5) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="p-2 sm:p-2.5 bg-[#111] border border-[#1c1c1c] rounded space-y-1.5">
                    <div class="flex justify-between items-center">
                        <div class="h-3 bg-[#262626] rounded w-20"></div>
                        <div class="h-3 bg-[#202020] rounded w-14"></div>
                    </div>
                    <div class="flex justify-between items-center pt-1 border-t border-[#1a1a1a]">
                        <div class="h-2.5 bg-[#1e1e1e] rounded w-16"></div>
                        <div class="h-2.5 bg-[#1e1e1e] rounded w-12"></div>
                    </div>
                </div>
            `;
        }
        return `<div class="space-y-1.5">${html}</div>`;
    },

    /**
     * Generator Skeleton Preview Struk Thermal
     */
    strukThermal() {
        return `
            <div class="max-w-[320px] mx-auto bg-[#0a0a0a] border border-[#222] p-5 rounded-lg space-y-3">
                <div class="flex flex-col items-center space-y-2 pb-3 border-b border-dashed border-[#222]">
                    <div class="h-4 bg-[#262626] rounded w-28"></div>
                    <div class="h-2.5 bg-[#1e1e1e] rounded w-36"></div>
                </div>
                <div class="space-y-2 py-2 border-b border-dashed border-[#222]">
                    <div class="flex justify-between"><div class="h-2.5 bg-[#202020] rounded w-16"></div><div class="h-2.5 bg-[#202020] rounded w-20"></div></div>
                    <div class="flex justify-between"><div class="h-2.5 bg-[#202020] rounded w-20"></div><div class="h-2.5 bg-[#202020] rounded w-16"></div></div>
                </div>
                <div class="flex justify-between items-center pt-2">
                    <div class="h-3.5 bg-[#262626] rounded w-16"></div>
                    <div class="h-4 bg-[#262626] rounded w-24"></div>
                </div>
            </div>
        `;
    },

    /**
     * Generator Skeleton Kartu Screenshot Monitor (Grid Kompak 8 Kolom)
     * @param {number} count Jumlah kartu skeleton (default: 16)
     */
    screenshotCards(count = 16) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="screenshot-card w-full h-full flex flex-col bg-[#121212] border border-[#1c1c1c] rounded-lg overflow-hidden">
                    <div class="p-1.5 px-2 border-b border-[#1c1c1c] flex justify-between items-center bg-[#171717]">
                        <div class="h-3 bg-[#262626] rounded w-12"></div>
                        <div class="h-3.5 w-3.5 bg-[#202020] rounded"></div>
                    </div>
                    <div class="relative w-full aspect-video bg-black flex flex-col items-center justify-center p-2">
                        <div class="w-6 h-6 rounded-full bg-[#1c1c1c] flex items-center justify-center">
                            <svg class="w-3.5 h-3.5 text-[#2a2a2a]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        </div>
                    </div>
                    <div class="px-2 py-1 text-[10px] flex justify-between items-center bg-[#0c0c0c] border-t border-[#1c1c1c] mt-auto">
                        <div class="h-2 bg-[#202020] rounded w-8"></div>
                        <div class="h-2 bg-[#262626] rounded w-14"></div>
                    </div>
                </div>
            `;
        }
        return html;
    }
    });
})();
