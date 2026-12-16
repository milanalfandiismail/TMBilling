// app/static/js/kasir/core/skeleton_tables.js
const SkeletonTables = {
    /**
     * Generator Skeleton Tabel Member Lengkap
     * Membangun tag <table> dan <thead> 6 kolom lengkap yang selaras dengan tampilan data Member.
     * @param {number} rows Jumlah baris
     */
    memberTable(rows = 5) {
        const count = typeof rows === 'number' && rows > 0 ? rows : 5;
        let rowsHtml = '';
        for (let i = 0; i < count; i++) {
            rowsHtml += `
                <tr class="">
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">
                        <div class="flex items-center gap-2">
                            <div class="w-7 h-7 sm:w-8 sm:h-8 2xl:w-9 2xl:h-9 rounded bg-[#1c1c1c] shrink-0"></div>
                            <div class="space-y-1">
                                <div class="h-3 2xl:h-4 bg-[#262626] rounded w-20 2xl:w-28"></div>
                                <div class="h-2 2xl:h-2.5 bg-[#1a1a1a] rounded w-14 2xl:w-20"></div>
                            </div>
                        </div>
                    </td>
                    <td class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-4 2xl:h-5 bg-[#202020] rounded w-14 2xl:w-16 mx-auto"></div>
                    </td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-3 2xl:h-4 bg-[#262626] rounded w-14 2xl:w-18 mx-auto"></div>
                    </td>
                    <td class="hidden md:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-3 2xl:h-4 bg-[#1e1e1e] rounded w-20 2xl:w-24 mx-auto"></div>
                    </td>
                    <td class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">
                        <div class="h-4 2xl:h-5 bg-[#202020] rounded-full w-12 2xl:w-14 mx-auto"></div>
                    </td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right">
                        <div class="flex items-center justify-end gap-1">
                            <div class="h-6 2xl:h-7 w-6 2xl:w-7 bg-[#202020] rounded"></div>
                            <div class="h-6 2xl:h-7 w-6 2xl:w-7 bg-[#202020] rounded"></div>
                        </div>
                    </td>
                </tr>
            `;
        }

        return `
            <div class="overflow-x-auto w-full border border-[#1c1c1c] rounded">
                <table class="w-full text-xs 2xl:text-sm">
                    <thead>
                        <tr class="border-b border-[#1c1c1c] bg-[#0c0c0c] text-neutral-400 text-[10px] sm:text-xs 2xl:text-sm uppercase tracking-wider">
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-medium">Member</th>
                            <th class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-medium">Grup</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-medium">Waktu</th>
                            <th class="hidden md:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-medium">Berlaku Sampai</th>
                            <th class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-medium">Status</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right font-medium">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1c1c1c]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },

    /**
     * Generator Skeleton Baris Log Sistem & Audit Trail
     * Menghasilkan baris <tr> yang selaras dengan 3-kolom mobile / 8-kolom desktop.
     * @param {number} count Jumlah baris skeleton (default: 8)
     */
    logRows(count = 8) {
        const rows = typeof count === 'number' && count > 0 ? count : 8;
        let mobileHtml = '';
        let desktopHtml = '';
        for (let i = 0; i < rows; i++) {
            mobileHtml += `
                <tr class="md:hidden border-b border-[#1c1c1c]">
                    <!-- Mobile: 3 Kolom Fluid -->
                    <td class="px-2 py-2">
                        <div class="h-2.5 bg-[#262626] rounded w-16 mb-1"></div>
                        <div class="h-3 bg-[#1e1e1e] rounded w-12"></div>
                    </td>
                    <td class="px-2 py-2">
                        <div class="h-3 bg-[#262626] rounded w-20 mb-1"></div>
                        <div class="h-2.5 bg-[#1c1c1c] rounded w-28"></div>
                    </td>
                    <td class="px-1.5 py-2 text-center">
                        <div class="h-5 bg-[#202020] rounded w-10 mx-auto"></div>
                    </td>
                </tr>
            `;
            desktopHtml += `
                <tr class="hidden md:table-row border-b border-[#1c1c1c]">
                    <!-- Desktop: 8 Kolom Lengkap -->
                    <td class="px-2 py-2 font-mono text-center">
                        <div class="h-3 bg-[#1e1e1e] rounded w-6 mx-auto"></div>
                    </td>
                    <td class="px-2 py-2">
                        <div class="h-2.5 bg-[#262626] rounded w-16 mb-1"></div>
                        <div class="h-2 bg-[#1c1c1c] rounded w-14"></div>
                    </td>
                    <td class="px-2 py-2 text-center">
                        <div class="h-4 bg-[#202020] rounded w-16 mx-auto"></div>
                    </td>
                    <td class="px-2 py-2 text-center">
                        <div class="h-4 bg-[#202020] rounded w-20 mx-auto"></div>
                    </td>
                    <td class="px-2 py-2">
                        <div class="h-3.5 bg-[#262626] rounded w-24"></div>
                    </td>
                    <td class="px-2.5 py-2">
                        <div class="h-3 bg-[#1e1e1e] rounded w-48"></div>
                    </td>
                    <td class="px-2 py-2 font-mono">
                        <div class="h-3 bg-[#1c1c1c] rounded w-20"></div>
                    </td>
                    <td class="px-1.5 py-2 text-center">
                        <div class="h-5 bg-[#202020] rounded w-12 mx-auto"></div>
                    </td>
                </tr>
            `;
        }
        return mobileHtml + desktopHtml;
    },
};
