// app/static/js/kasir/core/skeleton_reports_tables.js
(function () {
    const parts = window.__TM_SkeletonReportsParts = window.__TM_SkeletonReportsParts || {};
    Object.assign(parts, {
    /**
     * Generator Skeleton Tabel Akun Kasir & Admin Lengkap
     * @param {number} rows Jumlah baris operator
     */
    grupTable(rows = 5) {
        let rowsHtml = '';
        for (let i = 0; i < rows; i++) {
            rowsHtml += `
                <tr class="">
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center"><div class="h-3 bg-[#1e1e1e] rounded w-6 mx-auto"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left"><div class="h-3.5 bg-[#262626] rounded w-28 sm:w-36"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left"><div class="h-3 bg-[#1e1e1e] rounded w-36 sm:w-48"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right remote-hide-action"><div class="h-5 2xl:h-6 w-14 bg-[#181818] rounded ml-auto"></div></td>
                </tr>
            `;
        }

        return `
            <div class="overflow-x-auto w-full border border-[#1c1c1c] rounded">
                <table class="w-full text-xs 2xl:text-sm">
                    <thead>
                        <tr class="text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center w-12 font-bold">ID</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Nama Grup / Zona</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Keterangan & PC</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right font-bold w-24 sm:w-28 remote-hide-action">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1a1a1a]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },

    userTable(rows = 5) {
        let rowsHtml = '';
        for (let i = 0; i < rows; i++) {
            rowsHtml += `
                <tr class="">
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left"><div class="h-3.5 bg-[#262626] rounded w-28 sm:w-36"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center"><div class="h-3 bg-[#1e1e1e] rounded w-16 mx-auto"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left"><div class="h-3 bg-[#1e1e1e] rounded w-24"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center"><div class="h-4 bg-[#202020] rounded w-12 mx-auto"></div></td>
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right"><div class="h-5 2xl:h-6 w-16 bg-[#181818] rounded ml-auto"></div></td>
                </tr>
            `;
        }

        return `
            <div class="overflow-x-auto w-full border border-[#1c1c1c] rounded">
                <table class="w-full text-xs 2xl:text-sm">
                    <thead>
                        <tr class="text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Operator</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center font-bold">Role</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Benefit Bermain</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center font-bold">Status</th>
                            <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right font-bold w-24 sm:w-28">Kelola</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1a1a1a]">
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        `;
    },

    /**
     * Generator Skeleton Tabel Standar (Row x Col)
     * Cocok untuk baris tabel internal yang sudah berada di dalam <tbody>.
     * @param {number} rows Jumlah baris
     * @param {number} cols Jumlah kolom
     */
    tableRows(rows = 6, cols = 5) {
        let html = '';
        for (let r = 0; r < rows; r++) {
            html += `<tr class="border-b border-[#1c1c1c]">`;
            for (let c = 0; c < cols; c++) {
                const widthClass = (c === 0) ? 'w-20' : (c === cols - 1 ? 'w-16' : 'w-28');
                html += `
                    <td class="px-4 py-3.5 text-left">
                        <div class="h-3 bg-[#202020] rounded ${widthClass}"></div>
                    </td>
                `;
            }
            html += `</tr>`;
        }
        return html;
    },

    /**
     * Generator Skeleton Log Audit Sistem (Table Rows)
     * @param {number} count Jumlah baris log (default: 8)
     */
    logRows(count = 8) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <tr class="border-b border-[#1c1c1c]">
                    <td class="px-2 sm:px-2.5 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-2.5 bg-[#202020] rounded w-6"></div>
                    </td>
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-3 bg-[#262626] rounded w-20 sm:w-24"></div>
                    </td>
                    <td class="hidden lg:table-cell px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-3 bg-[#202020] rounded w-16"></div>
                    </td>
                    <td class="hidden lg:table-cell px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-3.5 bg-[#1e1e1e] rounded w-16"></div>
                    </td>
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-3 bg-[#262626] rounded w-16 sm:w-20"></div>
                    </td>
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-3 bg-[#1e1e1e] rounded w-28 sm:w-40"></div>
                    </td>
                    <td class="hidden lg:table-cell px-2 lg:px-2 xl:px-2.5 2xl:px-3 py-1 sm:py-1 2xl:py-1.5 text-left">
                        <div class="h-2.5 bg-[#202020] rounded w-16"></div>
                    </td>
                    <td class="px-1 sm:px-2 py-1 sm:py-1 2xl:py-1.5 text-center">
                        <div class="h-4 bg-[#202020] rounded w-10 mx-auto"></div>
                    </td>
                </tr>
            `;
        }
        return html;
    },
    });
})();
