// app/static/js/kasir/core/skeleton_reports_panels.js
(function () {
    const parts = window.__TM_SkeletonReportsParts = window.__TM_SkeletonReportsParts || {};
    Object.assign(parts, {
    /**
     * Generator Skeleton Sensor Hardware & Server Monitor
     * @param {number} count Jumlah baris monitor
     */
    monitorRows(count = 8) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="p-3 bg-[#111] border border-[#1c1c1c] rounded-lg flex items-center justify-between gap-4">
                    <div class="flex items-center gap-3">
                        <div class="h-4 bg-[#262626] rounded w-14"></div>
                        <div class="h-3 bg-[#202020] rounded w-28"></div>
                    </div>
                    <div class="flex items-center gap-4">
                        <div class="h-3 bg-[#202020] rounded w-16"></div>
                        <div class="h-3 bg-[#262626] rounded w-16"></div>
                    </div>
                </div>
            `;
        }
        return `<div class="space-y-2.5">${html}</div>`;
    },

    /**
     * Generator Skeleton 7 Cards Owner Analytics KPI
     * @param {number} count Jumlah card KPI (default 7)
     */
    analyticsCards(count = 7) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl p-5 space-y-3">
                    <div class="h-3 bg-[#202020] rounded w-28"></div>
                    <div class="h-6 bg-[#262626] rounded w-36"></div>
                    <div class="h-2.5 bg-[#1a1a1a] rounded w-20"></div>
                    <div class="space-y-1.5 pt-3 border-t border-[#1c1c1c]">
                        <div class="h-2.5 bg-[#202020] rounded w-full"></div>
                        <div class="h-2.5 bg-[#202020] rounded w-4/5"></div>
                    </div>
                </div>
            `;
        }
        return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:max-xl:grid-cols-2 xl:grid-cols-3 gap-4">${html}</div>`;
    },

    /**
     * Generator Skeleton Sesi Info pada Modal Tambah Waktu
     */
    modalTambahInfo() {
        return `
            <div class=" space-y-2">
                <div class="h-3.5 bg-[#262626] rounded w-48 mx-auto"></div>
                <div class="h-2.5 bg-[#202020] rounded w-32 mx-auto"></div>
            </div>
        `;
    },

    /**
     * Generator Skeleton Pilihan Paket pada Modal Buka Sesi & Tambah Waktu
     * @param {number} count Jumlah kartu paket
     */
    modalTambahPaket(count = 4) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="p-3 bg-[#111] border border-[#222] rounded-lg flex items-center justify-between">
                    <div class="space-y-1.5">
                        <div class="h-3 bg-[#262626] rounded w-24"></div>
                        <div class="h-2.5 bg-[#202020] rounded w-16"></div>
                    </div>
                    <div class="h-3.5 bg-[#262626] rounded w-16"></div>
                </div>
            `;
        }
        return `<div class="grid grid-cols-2 gap-2">${html}</div>`;
    },

    /**
     * Generator Skeleton Tampilan Spesifikasi & Telemetri Hardware pada Modal Detail PC
     */
    hardwareDetailView() {
        return `
            <div class="space-y-4 md:space-y-5 select-none">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl space-y-3">
                        <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2.5">
                            <div class="h-4 bg-[#262626] rounded w-40"></div>
                            <div class="h-3 bg-[#1e1e1e] rounded w-20"></div>
                        </div>
                        <div class="grid grid-cols-3 gap-2.5">
                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg h-20"></div>
                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg h-20"></div>
                            <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg h-20"></div>
                        </div>
                        <div class="p-2.5 bg-[#070707] border border-[#181818] rounded-lg h-16"></div>
                    </div>
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl space-y-3">
                        <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-2.5">
                            <div class="h-4 bg-[#262626] rounded w-36"></div>
                            <div class="h-3 bg-[#1e1e1e] rounded w-16"></div>
                        </div>
                        <div class="space-y-2">
                            <div class="h-8 bg-[#070707] border border-[#181818] rounded-lg"></div>
                            <div class="h-8 bg-[#070707] border border-[#181818] rounded-lg"></div>
                            <div class="h-8 bg-[#070707] border border-[#181818] rounded-lg"></div>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl space-y-3 h-48"></div>
                    <div class="p-4 sm:p-5 bg-[#0c0c0c] border border-[#202020] rounded-xl space-y-3 h-48"></div>
                </div>
            </div>
        `;
    },
    });
})();
