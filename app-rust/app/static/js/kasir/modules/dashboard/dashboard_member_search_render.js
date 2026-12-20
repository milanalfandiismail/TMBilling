// app/static/js/kasir/modules/dashboard/dashboard_member_search_render.js

/**
 * Dashboard - Member Search Render & Pagination Sub-module
 * Menangani render daftar member, pagination, dan pemilihan member.
 */
(function () {
    window.__TM_DashboardMemberSearchParts = window.__TM_DashboardMemberSearchParts || {};
    Object.assign(window.__TM_DashboardMemberSearchParts, {
    _renderMemberSearch() {
        const container = document.getElementById('member-search-results');
        if (!container) return;

        const perPage = this._getMemberSearchPerPage();
        this._searchPerPage = perPage;
        const total = this._searchFiltered.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        this._searchPage = Math.min(Math.max(1, Number(this._searchPage) || 1), totalPages);
        const start = (this._searchPage - 1) * perPage;
        const pageData = this._searchFiltered.slice(start, start + perPage);

        const countBadge = document.getElementById('member-search-count-badge');
        if (countBadge) {
            countBadge.innerText = `${total} Member Ditemukan (${perPage} per Halaman)`;
        }

        if (total === 0) {
            container.innerHTML = '<div class="flex justify-center py-12 text-neutral-500 text-xs sm:text-sm font-bold uppercase tracking-wider">Member tidak ditemukan</div>';
            this._renderMemberPagination(1, 0);
            return;
        }

        container.innerHTML = pageData.map(m => {
            const sisa = Utils.formatDurasiFriendly(m.waktu_saved || m.waktu_tersimpan);
            const grupNama = (typeof m.grup === 'object' ? (m.grup.nama || 'Reguler') : (m.grup || 'Reguler'));
            const grupWarna = m.grup_warna || '#737373';
            const initial = Utils.escapeHtml((m.username || '?').charAt(0).toUpperCase());
            const safeUsername = Utils.escapeHtml(m.username || '');
            const safeGrupNama = Utils.escapeHtml(grupNama);
            const safeNamaLengkap = Utils.escapeHtml(m.nama_lengkap || '-');
            return `
                <div  data-on-click="Dashboard._pilihMember" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}'
                    class="flex items-center justify-between p-3.5 sm:p-4 bg-[#171717] hover:bg-[#1b1b1b] border border-[#262626] hover:border-neutral-500 rounded cursor-pointer transition-all gap-3 sm:gap-4 select-none group">
                    <div class="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                        <div class="w-10 h-10 rounded bg-[#050505] border border-[#1c1c1c] group-hover:border-neutral-500 flex items-center justify-center text-neutral-200 font-bold text-xs sm:text-sm font-mono shrink-0 shadow-inner transition-colors">
                            ${initial}
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                                <span class="font-bold text-xs sm:text-sm md:text-base text-neutral-100 font-mono truncate">${safeUsername}</span>
                                <span class="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase style-grup-badge shrink-0" style="border: 1px solid ${grupWarna}30; color: ${grupWarna}; background-color: ${grupWarna}15;">${safeGrupNama}</span>
                            </div>
                            <div class="text-[11px] sm:text-xs text-neutral-400 truncate mt-0.5">${safeNamaLengkap}</div>
                        </div>
                    </div>
                    <div class="text-right shrink-0 ml-2">
                        <div class="text-[10px] sm:text-xs text-neutral-500 font-mono uppercase font-bold tracking-wider">Sisa Waktu</div>
                        <div class="text-xs sm:text-sm md:text-base font-bold text-emerald-400 font-mono mt-0.5">${sisa}</div>
                    </div>
                </div>
            `;
        }).join('');

        this._renderMemberPagination(this._searchPage, totalPages);
    },

    _renderMemberPagination(currentPage, totalPages) {
        const container = document.getElementById('member-search-pagination');
        if (!container) return;

        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        container.innerHTML = `
            <span class="text-[11px] sm:text-xs text-neutral-500 font-mono">Halaman ${currentPage} dari ${totalPages}</span>
            <div class="flex gap-2">
                <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["DOM.assign", ["Dashboard._searchPage", Math.max(1, currentPage - 1)]], ["Dashboard._renderMemberSearch", []]]).split("'").join("&#39;")}'
                    class="px-3.5 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs font-bold rounded transition-colors ${currentPage <= 1 ? 'opacity-30 cursor-not-allowed' : ''}"
                    ${currentPage <= 1 ? 'disabled' : ''}>
                    &larr; Sebelum
                </button>
                <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["DOM.assign", ["Dashboard._searchPage", Math.min(totalPages, currentPage + 1)]], ["Dashboard._renderMemberSearch", []]]).split("'").join("&#39;")}'
                    class="px-3.5 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-200 text-xs font-bold rounded transition-colors ${currentPage >= totalPages ? 'opacity-30 cursor-not-allowed' : ''}"
                    ${currentPage >= totalPages ? 'disabled' : ''}>
                    Selanjutnya &rarr;
                </button>
            </div>`;
    },

    _pilihMember(memberId) {
        Modal.closeModal();
        if (typeof MemberRefill !== 'undefined' && MemberRefill.tambahWaktu) {
            MemberRefill.tambahWaktu(memberId);
        } else {
            Toast.error('Gagal: modul refill belum siap');
        }
    },
    });
})();
