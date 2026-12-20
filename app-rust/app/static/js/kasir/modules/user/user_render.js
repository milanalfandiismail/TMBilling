(function () {
    window.__TM_UserParts = window.__TM_UserParts || {};
    Object.assign(window.__TM_UserParts, {
    render(users = null) {
        if (Array.isArray(users)) this._allUsers = users;
        const area = document.getElementById('user-table');
        if (!area) return;

        let filtered = this._allUsers || [];
        if (this.searchQuery) {
            const q = this.searchQuery;
            filtered = filtered.filter(u => 
                (u.username && u.username.toLowerCase().includes(q)) ||
                (u.nama_lengkap && u.nama_lengkap.toLowerCase().includes(q)) ||
                (u.role && u.role.toLowerCase().includes(q))
            );
        }

        if (filtered.length === 0) {
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            area.innerHTML = `
                <div class="flex flex-col items-center justify-center py-10 sm:py-14 2xl:py-20 text-neutral-500 bg-[#050505] border border-dashed border-[#1c1c1c] rounded">
                    <svg class="w-8 h-8 2xl:w-10 2xl:h-10 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                    <p class="text-xs 2xl:text-sm font-bold uppercase tracking-wider text-neutral-400">${this.searchQuery ? 'Staff Tidak Ditemukan' : 'Belum Ada User Staff'}</p>
                    <p class="text-[10px] 2xl:text-xs text-neutral-600 mt-0.5">${this.searchQuery ? 'Coba kata kunci pencarian lain' : 'Daftarkan akun kasir atau admin baru'}</p>
                </div>`;
            return;
        }

        const page = this.currentPage || 1;
        const perPage = this.perPage || this.getAdaptivePerPage();
        const total = filtered.length;
        const totalPages = Math.ceil(total / perPage) || 1;
        const safePage = Math.min(Math.max(1, page), totalPages);
        this.currentPage = safePage;
        const startIndex = (safePage - 1) * perPage;
        const pagedList = filtered.slice(startIndex, startIndex + perPage);

        const rowsHtml = pagedList.map(u => { const isSelf = !!(window.App && App.user && App.user.username === u.username);
            const roleBadge = u.role === 'admin'
                ? '<span class="px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-xs font-bold bg-[#2d1215] text-red-400 border border-red-900/30 uppercase tracking-wide">Admin</span>'
                : '<span class="px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-xs font-bold bg-[#171717] text-neutral-300 border border-[#262626] uppercase tracking-wide">Staff</span>';

            const statusBadge = u.aktif
                ? '<span class="inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-xs tracking-tight sm:tracking-normal text-emerald-400 font-mono"><span class="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-emerald-400"></span>Aktif</span>'
                : '<span class="inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-xs tracking-tight sm:tracking-normal text-neutral-500 font-mono"><span class="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-neutral-600"></span>Nonaktif</span>';

            const kuotaDisplay = u.role === 'kasir'
                ? `<div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-0.5 sm:gap-1.5 font-mono text-[10px] sm:text-xs 2xl:text-sm min-w-0">
                    <span class="text-neutral-200 font-medium whitespace-nowrap">${Math.floor((u.sisa_kuota_menit || 0) / 60)}j ${(u.sisa_kuota_menit || 0) % 60}m</span>
                    <span class="text-neutral-500 text-[9px] sm:text-xs whitespace-nowrap">/ ${Math.floor((u.kuota_main_bulanan || 0) / 60)} Jam</span>
                    <button  data-on-click="User.resetKuota" data-on-click-args='${JSON.stringify([u.id, Utils.escapeHtml(u.username)]).split("'").join("&#39;")}' title="Reset Kuota Bermain" class="p-0.5 sm:p-1 hover:bg-[#1a1a1a] rounded text-amber-400/80 hover:text-amber-400 transition-colors flex items-center justify-center">
                        <svg class="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                    </button>
                   </div>`
                : '<span class="text-neutral-600 text-xs font-mono">-</span>';

            const initial = (u.username || '?').charAt(0).toUpperCase();

            return `
                <tr class="hover:bg-[#121212] transition-colors">
                    <td class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left">
                        <div class="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                            <div class="w-5 h-5 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold text-[10px] sm:text-xs 2xl:text-sm shrink-0">
                                ${initial}
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="font-bold text-neutral-200 text-[11px] sm:text-xs 2xl:text-sm truncate font-mono">${Utils.escapeHtml(u.username)}</div>
                                <div class="text-[10px] sm:text-xs text-neutral-500 truncate">${Utils.escapeHtml(u.nama_lengkap || '-')}</div>
                            </div>
                        </div>
                    </td>
                    <td class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center">
                        ${roleBadge}
                    </td>
                    <td class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left">
                        ${kuotaDisplay}
                    </td>
                    <td class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center">
                        ${statusBadge}
                    </td>
                    <td class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right">
                        <div class="flex flex-col sm:flex-row items-center justify-end gap-1 sm:gap-1.5">
                            <button  data-on-click="User.edit" data-on-click-args='${JSON.stringify([u.id]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-neutral-300 hover:bg-neutral-100 hover:text-black transition-colors flex items-center justify-center shrink-0" 
                                title="Edit Akun">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            </button>
                            <button ${isSelf ? 'disabled title="Akun sendiri"' : ''} data-on-click="User.archive" data-on-click-args='${JSON.stringify([u.id]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-amber-400 hover:bg-amber-500 hover:text-black transition-colors flex items-center justify-center shrink-0" 
                                title="Arsipkan Akun">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                            </button>
                            <button ${isSelf ? 'disabled title="Akun sendiri"' : ''} data-on-click="User.delete" data-on-click-args='${JSON.stringify([u.id, Utils.escapeHtml(u.username)]).split("'").join("&#39;")}' 
                                class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center shrink-0" 
                                title="Hapus Akun Permanen">
                                <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        let paginationHtml = '';
        if (totalPages > 1) {
            paginationHtml = `
                <div class="flex flex-wrap items-center justify-between gap-1.5 py-1.5 2xl:py-2 px-2 sm:px-2.5 2xl:px-4 mt-2 2xl:mt-3 bg-[#050505] border border-[#1c1c1c] rounded text-xs 2xl:text-sm font-mono">
                    <button  data-on-click="User.changePage" data-on-click-args='${JSON.stringify([safePage - 1]).split("'").join("&#39;")}' 
                        ${safePage <= 1 ? 'disabled class="px-2 2xl:px-3 py-0.5 2xl:py-1 rounded text-neutral-600 cursor-not-allowed"' : 'class="px-2 2xl:px-3 py-0.5 2xl:py-1 rounded text-neutral-300 hover:text-white hover:bg-[#161616] transition-colors"'}>
                        &larr; Prev
                    </button>
                    <span class="text-neutral-400 text-[10px] sm:text-xs 2xl:text-sm">
                        Hal <strong class="text-neutral-100">${safePage}</strong> dari <strong class="text-neutral-100">${totalPages}</strong> (${total} User)
                    </span>
                    <button  data-on-click="User.changePage" data-on-click-args='${JSON.stringify([safePage + 1]).split("'").join("&#39;")}' 
                        ${safePage >= totalPages ? 'disabled class="px-2 2xl:px-3 py-0.5 2xl:py-1 rounded text-neutral-600 cursor-not-allowed"' : 'class="px-2 2xl:px-3 py-0.5 2xl:py-1 rounded text-neutral-300 hover:text-white hover:bg-[#161616] transition-colors"'}>
                        Next &rarr;
                    </button>
                </div>
            `;
        }

        const mobileHtml = typeof this.renderMobileCards === 'function'
            ? this.renderMobileCards(pagedList)
            : '';

        // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
        area.innerHTML = `
            <div class="hidden lg:block">
            <div class="user-table-scroll w-full overflow-hidden border border-[#1c1c1c] rounded">
                <table class="w-full table-fixed text-xs 2xl:text-sm">
                    <thead>
                        <tr class="text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold w-[34%] sm:w-auto">Operator</th>
                            <th class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center font-bold w-9 sm:w-auto">Role</th>
                            <th class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-left font-bold">Benefit Bermain</th>
                            <th class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-center font-bold w-[52px] sm:w-auto">Status</th>
                            <th class="px-1 sm:px-3 2xl:px-4 py-2 2xl:py-2.5 text-right font-bold w-8 sm:w-32">Kelola</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#1a1a1a]">
                        ${rowsHtml}
                    </tbody>
                </table>
                </div>
            </div>
            <div class="lg:hidden">
                ${mobileHtml}
            </div>
            ${paginationHtml}
        `;
    },
    });
})();
