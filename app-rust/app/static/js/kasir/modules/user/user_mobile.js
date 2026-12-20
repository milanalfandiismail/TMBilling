(function () {
    window.__TM_UserParts = window.__TM_UserParts || {};
    Object.assign(window.__TM_UserParts, {
        renderMobileCards(list) {
            if (!Array.isArray(list) || list.length === 0) return '';
            return `<div class="space-y-2">${list.map(u => {
                const isSelf = !!(window.App && App.user && App.user.username === u.username);
                const roleBadge = u.role === 'admin'
                    ? '<span class="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#2d1215] text-red-400 border border-red-900/30 uppercase tracking-wide whitespace-nowrap">Admin</span>'
                    : '<span class="inline-flex shrink-0 items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#171717] text-neutral-300 border border-[#262626] uppercase tracking-wide whitespace-nowrap">Staff</span>';
                const statusBadge = u.aktif
                    ? '<span class="inline-flex items-center gap-1 text-[9px] text-emerald-400 font-mono whitespace-nowrap"><span class="w-1 h-1 rounded-full bg-emerald-400"></span>Aktif</span>'
                    : '<span class="inline-flex items-center gap-1 text-[9px] text-neutral-500 font-mono whitespace-nowrap"><span class="w-1 h-1 rounded-full bg-neutral-600"></span>Nonaktif</span>';
                const initial = Utils.escapeHtml((u.username || '?').charAt(0).toUpperCase());
                const username = Utils.escapeHtml(u.username || '-');
                const fullName = Utils.escapeHtml(u.nama_lengkap || '-');
                const kuota = u.role === 'kasir'
                    ? `<div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px] min-w-0">
                            <span class="text-neutral-200 font-medium whitespace-nowrap">${Math.floor((u.sisa_kuota_menit || 0) / 60)}j ${(u.sisa_kuota_menit || 0) % 60}m</span>
                            <span class="text-neutral-500 text-[9px] whitespace-nowrap">/ ${Math.floor((u.kuota_main_bulanan || 0) / 60)} Jam</span>
                            <button data-on-click="User.resetKuota" data-on-click-args='${JSON.stringify([u.id, Utils.escapeHtml(u.username)]).split("'").join("&#39;")}' title="Reset Kuota Bermain" class="w-8 h-8 -my-1 hover:bg-[#1a1a1a] rounded text-amber-400/80 hover:text-amber-400 transition-colors flex items-center justify-center shrink-0">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                            </button>
                        </div>`
                    : '<span class="text-neutral-600 text-xs font-mono">-</span>';
                return `
                    <article class="user-mobile-card w-full min-w-0 overflow-hidden rounded border border-[#1c1c1c] bg-[#080808] px-2.5 py-2">
                        <div class="flex items-start gap-2">
                            <div class="w-7 h-7 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold text-xs shrink-0">${initial}</div>
                            <div class="min-w-0 flex-1">
                                <div class="font-bold text-neutral-200 text-[11px] break-words font-mono">${username}</div>
                                <div class="text-[10px] text-neutral-500 break-words">${fullName}</div>
                            </div>
                            <div class="flex shrink-0 flex-col items-end gap-1">
                                ${roleBadge}
                                ${statusBadge}
                            </div>
                        </div>
                        <div class="mt-2 flex items-end justify-between gap-2 border-t border-[#1c1c1c] pt-1.5">
                            <div class="min-w-0 flex-1">
                                <div class="text-[9px] uppercase tracking-wider text-neutral-500 font-mono">Benefit Bermain</div>
                                <div class="mt-0.5">${kuota}</div>
                            </div>
                            <div class="flex items-center justify-end gap-1.5 shrink-0">
                                <button data-on-click="User.edit" data-on-click-args='${JSON.stringify([u.id]).split("'").join("&#39;")}' title="Edit Akun" class="w-8 h-8 rounded bg-[#171717] border border-[#262626] text-neutral-300 hover:bg-neutral-100 hover:text-black transition-colors flex items-center justify-center">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                <button ${isSelf ? 'disabled title="Akun sendiri"' : ''} data-on-click="User.archive" data-on-click-args='${JSON.stringify([u.id]).split("'").join("&#39;")}' title="Arsipkan Akun" class="w-8 h-8 rounded bg-[#171717] border border-[#262626] text-amber-400 hover:bg-amber-500 hover:text-black transition-colors flex items-center justify-center${isSelf ? ' opacity-40 cursor-not-allowed' : ''}">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                                </button>
                                <button ${isSelf ? 'disabled title="Akun sendiri"' : ''} data-on-click="User.delete" data-on-click-args='${JSON.stringify([u.id, Utils.escapeHtml(u.username)]).split("'").join("&#39;")}' title="Hapus Akun Permanen" class="w-8 h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center${isSelf ? ' opacity-40 cursor-not-allowed' : ''}">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </div>
                    </article>`;
            }).join('')}</div>`;
        }
    });
})();
