// app/static/js/kasir/core/skeleton_game.js
const SkeletonGame = {
    /**
     * Generator Skeleton Baris Katalog Game & Aplikasi
     * @param {number} count Jumlah baris skeleton (default: 6)
     */
    gameRows(count = 6) {
        const rows = typeof count === 'number' && count > 0 ? count : 6;
        let mobileHtml = '';
        let desktopHtml = '';
        for (let i = 0; i < rows; i++) {
            mobileHtml += `
                <tr class="md:hidden border-b border-[#1c1c1c]">
                    <td class="px-2 py-2">
                        <div class="flex items-center gap-2">
                            <div class="w-8 h-11 bg-[#1e1e1e] rounded flex-shrink-0"></div>
                            <div class="space-y-1.5 flex-1">
                                <div class="h-3 bg-[#262626] rounded w-24"></div>
                                <div class="h-2.5 bg-[#1c1c1c] rounded w-14"></div>
                            </div>
                        </div>
                    </td>
                    <td class="px-2 py-2">
                        <div class="h-2.5 bg-[#202020] rounded w-16 mb-1"></div>
                        <div class="h-2.5 bg-[#1c1c1c] rounded w-12"></div>
                    </td>
                    <td class="px-1.5 py-2 text-center">
                        <div class="h-5 bg-[#202020] rounded w-12 mx-auto"></div>
                    </td>
                </tr>
            `;
            desktopHtml += `
                <tr class="hidden md:table-row border-b border-[#1c1c1c]">
                    <td class="px-2.5 py-2">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-11 bg-[#1e1e1e] rounded flex-shrink-0"></div>
                            <div class="space-y-1.5 flex-1">
                                <div class="h-3 bg-[#262626] rounded w-32"></div>
                                <div class="h-2.5 bg-[#1c1c1c] rounded w-48"></div>
                            </div>
                        </div>
                    </td>
                    <td class="px-2 py-2 text-center">
                        <div class="h-4 bg-[#202020] rounded w-14 mx-auto"></div>
                    </td>
                    <td class="px-2.5 py-2">
                        <div class="h-4 bg-[#202020] rounded w-28"></div>
                    </td>
                    <td class="px-2 py-2 text-center">
                        <div class="h-4 bg-[#202020] rounded w-10 mx-auto"></div>
                    </td>
                    <td class="px-2 py-2 text-center">
                        <div class="h-5 bg-[#202020] rounded w-16 mx-auto"></div>
                    </td>
                </tr>
            `;
        }
        return mobileHtml + desktopHtml;
    },

    /**
     * Generator Skeleton Paket & Tarif (Grouped Table Layout)
     * @param {number} groups Jumlah grup paket (default 2: misal REGULER, VIP)
    /**
     * Generator Skeleton Tabel Paket Billing (Single Group, Adaptive Rows)
     * @param {number} rows Jumlah baris skeleton (default: 5)
     */
    paketTable(rows = 5) {
        const count = typeof rows === 'number' && rows > 0 ? rows : 5;
        let rowsHtml = '';
        for (let r = 0; r < count; r++) {
            rowsHtml += `
                <tr class="">
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">
                        <div class="h-3 2xl:h-4 bg-[#1e1e1e] rounded w-28 sm:w-36 2xl:w-48"></div>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-3 2xl:h-4 bg-[#181818] rounded w-14 2xl:w-16 mx-auto"></div>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-3 2xl:h-4 bg-[#1e1e1e] rounded w-16 2xl:w-20 mx-auto"></div>
                    </td>
                    <td class="hidden sm:table-cell px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-3 2xl:h-4 bg-[#181818] rounded w-12 2xl:w-16 mx-auto"></div>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right remote-hide-action">
                        <div class="h-5 2xl:h-6 w-12 2xl:w-14 bg-[#181818] rounded ml-auto"></div>
                    </td>
                </tr>
            `;
        }
        return `
            <div class="overflow-x-auto w-full border border-[#1c1c1c] rounded">
                <table class="w-full text-xs 2xl:text-sm">
                    <thead>
                        <tr class="text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold w-2/5 sm:w-1/3">Paket</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/4 sm:w-1/5">Durasi</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/4 sm:w-1/5">Harga</th>
                            <th class="hidden sm:table-cell px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/6">Masa Aktif</th>
                            <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right font-bold w-16 sm:w-20 2xl:w-24 remote-hide-action">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1a1a1a]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },
};
