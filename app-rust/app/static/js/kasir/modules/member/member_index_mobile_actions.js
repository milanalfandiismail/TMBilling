// app/static/js/kasir/modules/member/mobile_actions.js

(function () {
    window.__TM_MemberMobileActions = {
    showMobileActions(id) {
        const m = (this.allMembers || []).find(x => x.id === id);
        if (!m) return;
        const username = m.username || '-';
        const grupNama = (typeof m.grup === 'object' ? m.grup.nama : m.grup) || 'reguler';
        const modalHtml = `
            <div class="text-left space-y-3 p-1">
                <div class="flex items-center justify-between border-b border-[#262626] pb-2.5">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold text-xs">
                            ${Utils.escapeHtml(username.charAt(0).toUpperCase())}
                        </div>
                        <div>
                            <div class="font-bold text-neutral-200 text-sm">${Utils.escapeHtml(username)}</div>
                            <div class="text-[11px] text-neutral-500">${Utils.escapeHtml(m.nama_lengkap || '-')}</div>
                        </div>
                    </div>
                    <span class="text-[10px] px-2 py-0.5 rounded font-bold uppercase" style="background-color: ${Utils.escapeHtml(m.grup_warna || '#737373')}20; color: ${Utils.escapeHtml(m.grup_warna || '#737373')}; border: 1px solid ${Utils.escapeHtml(m.grup_warna || '#737373')}40;">
                        ${Utils.escapeHtml(grupNama)}
                    </span>
                </div>
                <div class="grid grid-cols-2 gap-2 text-xs font-mono py-1">
                    <div class="bg-[#0a0a0a] border border-[#1f1f1f] p-2 rounded">
                        <span class="text-neutral-500 block text-[10px]">SISA WAKTU</span>
                        <span class="text-neutral-200 font-bold">${Utils.formatMenit(m.waktu_tersimpan)}</span>
                    </div>
                    <div class="bg-[#0a0a0a] border border-[#1f1f1f] p-2 rounded">
                        <span class="text-neutral-500 block text-[10px]">STATUS</span>
                        <span class="${m.aktif ? 'text-emerald-400' : 'text-neutral-500'} font-bold">${m.aktif ? 'Aktif' : 'Terkunci'}</span>
                    </div>
                </div>
                <div class="space-y-1.5 pt-1">
                    <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["MemberRefill.tambahWaktu", [m.id]]]).split("'").join("&#39;")}' class="w-full flex items-center justify-between px-3 py-2.5 bg-neutral-100 hover:bg-white text-black font-bold text-xs rounded-lg transition-colors">
                        <span class="flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                            Isi Saldo / Tambah Waktu
                        </span>
                        <span class="text-[10px] opacity-75">Beli Paket</span>
                    </button>
                    <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Member.showDetail", [m.id]]]).split("'").join("&#39;")}' class="w-full flex items-center justify-between px-3 py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-xs rounded-lg transition-colors font-semibold">
                        <span class="flex items-center gap-2">
                            <svg class="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                            Lihat Detail & Riwayat
                        </span>
                        <span class="text-neutral-500 text-[10px]">&rarr;</span>
                    </button>
                    <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Member.edit", [m.id]]]).split("'").join("&#39;")}' class="w-full flex items-center justify-between px-3 py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-xs rounded-lg transition-colors font-semibold">
                        <span class="flex items-center gap-2">
                            <svg class="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            Edit Profil
                        </span>
                        <span class="text-neutral-500 text-[10px]">&rarr;</span>
                    </button>
                    ${(window.App && App.user && App.user.role === 'kasir') ? '' : `
                    <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Member.archive", [m.id]]]).split("'").join("&#39;")}' class="w-full flex items-center justify-between px-3 py-2 bg-amber-950/20 hover:bg-amber-900/30 border border-amber-900/40 text-amber-400 text-xs rounded-lg transition-colors font-semibold">
                        <span class="flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                            Arsipkan Member
                        </span>
                        <span class="text-amber-500 text-[10px]">Nonaktifkan</span>
                    </button>
                    <button  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Member.delete", [m.id, m.username || m.nama]]]).split("'").join("&#39;")}' class="w-full flex items-center justify-between px-3 py-2 bg-red-950/20 hover:bg-red-900/30 border border-red-900/40 text-red-400 text-xs rounded-lg transition-colors font-semibold">
                        <span class="flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            Hapus Akun
                        </span>
                        <span class="text-red-500 text-[10px]">Permanen</span>
                    </button>`}
                </div>
            </div>
        `;
        const modalContainerHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-xl p-4 sm:p-5 max-w-sm w-full mx-auto shadow-2xl">
                ${modalHtml}
                <div class="mt-3 pt-2 border-t border-[#1c1c1c]">
                    <button  data-on-click="Modal.closeModal" class="w-full py-2 bg-[#1a1a1a] hover:bg-[#222] border border-[#2a2a2a] text-neutral-300 text-xs font-bold rounded-lg transition-colors">Tutup</button>
                </div>
            </div>
        `;
        if (typeof Modal !== 'undefined' && typeof Modal.show === 'function') {
            Modal.show(modalContainerHtml, null, { disableBackdropClose: false });
        }
    },
    };
})();
