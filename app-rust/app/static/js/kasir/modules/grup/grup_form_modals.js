(function () {
    window.__TM_GrupParts = window.__TM_GrupParts || {};
    Object.assign(window.__TM_GrupParts, {
    showAddModal() {
        const formHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-4 sm:p-5 max-w-md w-full shadow-2xl">
                <div class="flex items-center justify-between pb-3 border-b border-[#1c1c1c] mb-3">
                    <div>
                        <h3 class="text-xs sm:text-sm font-bold text-neutral-100 uppercase tracking-wider">Tambah Grup Baru</h3>
                        <p class="text-[10px] sm:text-xs text-neutral-500">Buat zona / kelompok PC baru</p>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-6 h-6 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-white flex items-center justify-center text-xs">&times;</button>
                </div>
                <div class="space-y-3">
                    <div>
                        <label for="modal-grup-nama" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Grup <span class="text-red-400">*</span></label>
                        <input type="text" id="modal-grup-nama" maxlength="30" minlength="2" placeholder="Contoh: VIP, REGULER" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 font-mono uppercase">
                        <p class="text-[9px] text-neutral-600 mt-0.5">2 - 30 karakter</p>
                    </div>
                    <div>
                        <label for="modal-grup-ket" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Keterangan <span class="text-neutral-500 lowercase">(opsional)</span></label>
                        <input type="text" id="modal-grup-ket" maxlength="200" placeholder="Deskripsi zona (opsional)" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500">
                    </div>
                    <div>
                        <label for="modal-grup-warna" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Warna Grup</label>
                        <div class="flex items-center gap-2 px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded">
                            <input type="color" id="modal-grup-warna" value="#3b82f6" class="w-6 h-6 rounded border-0 bg-transparent cursor-pointer">
                            <span class="text-[10px] sm:text-xs text-neutral-400">Warna aksen lencana & map PC</span>
                        </div>
                    </div>
                </div>
                <div class="flex gap-2 justify-end mt-4 pt-3 border-t border-[#1c1c1c]">
                    <button  data-on-click="Modal.closeModal" class="px-3 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-400 text-xs font-bold rounded transition-colors">Batal</button>
                    <button  data-on-click="Grup.add" class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                        Simpan Grup
                    </button>
                </div>
            </div>`;
        Modal.show(formHtml, null, { disableBackdropClose: true });
    },

    showEditModal(id, nama, keterangan, warna) {
        const bersih = (v) => String(v == null ? '' : v).replace(/^"+|"+$/g, ' ').trim();
        nama = bersih(nama);
        keterangan = bersih(keterangan);
        const formHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-4 sm:p-5 max-w-md w-full shadow-2xl">
                <input type="hidden" id="modal-grup-old-nama" value="${Utils.escapeHtml(nama)}">
                <div class="flex items-center justify-between pb-3 border-b border-[#1c1c1c] mb-3">
                    <div>
                        <h3 class="text-xs sm:text-sm font-bold text-neutral-100 uppercase tracking-wider">Edit Grup PC</h3>
                        <p class="text-[10px] sm:text-xs text-neutral-500">Perbarui informasi grup <strong class="text-neutral-300 font-mono">${Utils.escapeHtml(nama)}</strong></p>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-6 h-6 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-white flex items-center justify-center text-xs">&times;</button>
                </div>
                <div class="space-y-3">
                    <div>
                        <label for="modal-grup-nama" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Grup <span class="text-red-400">*</span></label>
                        <input type="text" id="modal-grup-nama" maxlength="30" minlength="2" value="${Utils.escapeHtml(nama)}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 font-mono uppercase">
                        <p class="text-[9px] text-neutral-600 mt-0.5">2 - 30 karakter</p>
                    </div>
                    <div>
                        <label for="modal-grup-ket" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Keterangan <span class="text-neutral-500 lowercase">(opsional)</span></label>
                        <input type="text" id="modal-grup-ket" maxlength="200" value="${Utils.escapeHtml(keterangan || '')}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500">
                    </div>
                    <div>
                        <label for="modal-grup-warna" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Warna Grup</label>
                        <div class="flex items-center gap-2 px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded">
                            <input type="color" id="modal-grup-warna" value="${Utils.escapeHtml(warna || '#3b82f6')}" class="w-6 h-6 rounded border-0 bg-transparent cursor-pointer">
                            <span class="text-[10px] sm:text-xs text-neutral-400">Warna aksen lencana & map PC</span>
                        </div>
                    </div>
                </div>
                <div class="flex gap-2 justify-end mt-4 pt-3 border-t border-[#1c1c1c]">
                    <button  data-on-click="Modal.closeModal" class="px-3 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-400 text-xs font-bold rounded transition-colors">Batal</button>
                    <button  data-on-click="Grup.edit" data-on-click-args='${JSON.stringify([id]).split("'").join("&#39;")}' class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                        Simpan Perubahan
                    </button>
                </div>
            </div>`;
        Modal.show(formHtml, null, { disableBackdropClose: true });
    },
    });
})();
