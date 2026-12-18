// app/static/js/kasir/modules/member/member_modal_edit.js

window.__TMMemberModalEdit = {
    showEditModal(member, groups) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const currentGrup = (typeof member.grup === 'object' ? member.grup.nama : member.grup) || 'reguler';
        const grupOptions = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}" ${currentGrup === g.nama ? 'selected' : ''}>${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');

        const formHtml = `
            <div class="bg-[#111] border border-[#2a2a2a] rounded-xl p-4 md:p-6 max-w-md w-[calc(100%-2rem)] mx-auto md:w-full max-h-[85vh] overflow-y-auto scrollbar-thin my-auto shadow-2xl">
                <div class="flex items-center justify-between mb-5 pb-4 border-b border-[#2a2a2a]">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
                            <svg class="w-5 h-5 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-neutral-100 tracking-wide">Edit Member</h3>
                            <p class="text-[10px] lg:text-xs xl:text-sm text-neutral-500 font-mono mt-0.5">${Utils.escapeHtml(member.username)}</p>
                        </div>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-8 h-8 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-neutral-400 hover:text-neutral-100 hover:bg-[#222] transition-colors flex items-center justify-center text-lg leading-none">&times;</button>
                </div>
                <div class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label for="edit-member-nama" class="block text-[10px] lg:max-xl:text-xs xl:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Lengkap</label>
                            <input type="text" id="edit-member-nama" maxlength="100" value="${Utils.escapeHtml(member.nama_lengkap || '')}" class="w-full px-3 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors">
                            <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-normal font-sans">Opsional, maksimal 100 karakter</p>
                        </div>
                        <div>
                            <label for="edit-member-grup" class="block text-[10px] lg:max-xl:text-xs xl:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Tipe Akun</label>
                            <select id="edit-member-grup" class="w-full px-3 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors">${grupOptions}</select>
                        </div>
                    </div>
                    <div>
                        <label for="edit-member-email" class="block text-[10px] lg:max-xl:text-xs xl:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Email</label>
                        <input type="email" id="edit-member-email" maxlength="120" value="${Utils.escapeHtml(member.email || '')}" class="w-full px-3 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors">
                        <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-normal font-sans">Opsional, maksimal 120 karakter</p>
                    </div>
                    <div>
                        <label for="edit-member-password" class="block text-[10px] lg:max-xl:text-xs xl:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Password Baru <span class="text-neutral-500 text-[9px] font-normal lowercase">(opsional)</span></label>
                        <input type="password" id="edit-member-password" maxlength="16" minlength="4" placeholder="Kosongkan jika tidak ganti" class="w-full px-3 py-2.5 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg text-xs lg:text-base text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors">
                        <p class="text-[9px] lg:max-xl:text-[10px] xl:text-xs 2xl:text-sm text-neutral-500 mt-1 font-normal font-sans">Kosongkan jika tidak ingin mengubah (4 - 16 karakter)</p>
                    </div>
                </div>
                <div class="flex gap-3 justify-end mt-6 pt-4 border-t border-[#2a2a2a]">
                    <button  data-on-click="Modal.closeModal" class="px-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] hover:bg-[#222] text-neutral-400 text-xs lg:text-base font-bold rounded-lg transition-colors">Batal</button>
                    <button  data-on-click="Member.doEdit" data-on-click-args='${JSON.stringify([member.id]).split("'").join("&#39;")}' class="px-5 py-2.5 bg-neutral-100 hover:bg-white text-black text-xs lg:text-base font-bold rounded-lg transition-colors">Simpan</button>
                </div>
            </div>`;
        Modal.show(formHtml, null, { disableBackdropClose: true });
    }
};
