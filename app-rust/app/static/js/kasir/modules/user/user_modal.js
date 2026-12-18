(function () {
    window.__TM_UserParts = window.__TM_UserParts || {};
    Object.assign(window.__TM_UserParts, {
    openAddModal() { this.showFormModal(); },

    showFormModal(userData = null) {
        this.editingId = userData ? userData.id : null;
        const isEdit = !!userData;

        const modalHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-4 sm:p-5 max-w-lg w-full shadow-2xl">
                <div class="flex items-center justify-between pb-3 border-b border-[#1c1c1c] mb-3">
                    <div>
                        <h3 class="text-xs sm:text-sm font-bold text-neutral-100 uppercase tracking-wider">${isEdit ? 'Edit Akun Staff' : 'Tambah Staff Baru'}</h3>
                        <p class="text-[10px] sm:text-xs text-neutral-500">${isEdit ? 'Perbarui informasi dan hak akses pengguna' : 'Daftarkan staf kasir atau administrator sistem'}</p>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-6 h-6 rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:text-white flex items-center justify-center text-xs">&times;</button>
                </div>
                <div class="space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                        <div>
                            <label for="inp-user-username" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Username <span class="text-red-400">*</span></label>
                            <input type="text" id="inp-user-username" maxlength="30" minlength="3" placeholder="Contoh: kasir1" value="${userData ? Utils.escapeHtml(userData.username) : ''}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 font-mono">
                            <p class="text-[9px] text-neutral-600 mt-0.5">3 - 30 karakter</p>
                        </div>
                        <div>
                            <label for="inp-user-nama" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Lengkap</label>
                            <input type="text" id="inp-user-nama" maxlength="100" placeholder="Contoh: John Doe" value="${userData ? Utils.escapeHtml(userData.nama_lengkap || '') : ''}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500">
                        </div>
                    </div>
                    <div>
                        <label for="inp-user-pass" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Password ${isEdit ? '<span class="text-neutral-500 lowercase font-normal">(opsional)</span>' : '<span class="text-red-400">*</span>'}</label>
                        <input type="password" id="inp-user-pass" maxlength="32" minlength="6" placeholder="${isEdit ? '•••••••• (Biarkan kosong jika tidak diubah)' : 'Minimal 6 karakter'}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500">
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                        <div>
                            <label for="inp-user-role" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Role Hak Akses</label>
                            <select id="inp-user-role" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 focus:outline-none focus:border-neutral-500">
                                <option value="kasir" ${userData?.role === 'kasir' ? 'selected' : ''}>Staff Kasir</option>
                                <option value="admin" ${userData?.role === 'admin' ? 'selected' : ''}>Administrator</option>
                            </select>
                        </div>
                        <div>
                            <label for="inp-user-aktif" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Status Akun</label>
                            <select id="inp-user-aktif" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 focus:outline-none focus:border-neutral-500">
                                <option value="true" ${userData?.aktif !== false ? 'selected' : ''}>Aktif (Bisa Login)</option>
                                <option value="false" ${userData?.aktif === false ? 'selected' : ''}>Nonaktif (Diblokir)</option>
                            </select>
                        </div>
                    </div>
                    <div id="wrapper-kuota-main" class="${userData?.role === 'admin' ? 'hidden' : ''}">
                        <label for="inp-user-kuota" class="block text-[10px] sm:text-xs font-bold text-neutral-400 uppercase tracking-wider mb-1">Benefit Kuota Main Bulanan (Jam)</label>
                        <div class="relative">
                            <input type="number" id="inp-user-kuota" min="0" max="720" value="${userData ? Math.floor((userData.kuota_main_bulanan || 0) / 60) : 10}" class="w-full px-2.5 py-1.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 no-spinners [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-mono">
                            <span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 text-xs font-mono">Jam</span>
                        </div>
                        <p class="text-[9px] text-neutral-600 mt-0.5">Benefit bermain gratis di luar jam kerja (0 - 720 Jam)</p>
                    </div>
                </div>
                <div class="flex gap-2 justify-end mt-4 pt-3 border-t border-[#1c1c1c]">
                    <button  data-on-click="Modal.closeModal" class="px-3 py-1.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-400 text-xs font-bold rounded transition-colors">Batal</button>
                    <button  data-on-click="User.addOrupdate" class="px-3 py-1.5 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${isEdit ? 'M5 13l4 4L19 7' : 'M12 4v16m8-8H4'}"></path></svg>
                        ${isEdit ? 'Simpan Perubahan' : 'Daftarkan User'}
                    </button>
                </div>
            </div>`;
        Modal.show(modalHtml);
        if (this.editingId && window.App && App.user && userData && App.user.username === userData.username) { const r = document.getElementById('inp-user-role'); const a = document.getElementById('inp-user-aktif'); if (r) r.disabled = true; if (a) a.disabled = true; }

        setTimeout(() => {
            const roleEl = document.getElementById('inp-user-role');
            const kuotaWrap = document.getElementById('wrapper-kuota-main');
            if (roleEl && kuotaWrap) {
                roleEl.addEventListener('change', () => {
                    if (roleEl.value === 'kasir') {
                        kuotaWrap.classList.remove('hidden');
                    } else {
                        kuotaWrap.classList.add('hidden');
                    }
                });
            }
        }, 50);
    },

    async addOrupdate() {
        const username = document.getElementById('inp-user-username').value.trim();
        const nama_lengkap = document.getElementById('inp-user-nama').value.trim();
        const password = document.getElementById('inp-user-pass').value;
        const role = document.getElementById('inp-user-role').value;
        const aktif = document.getElementById('inp-user-aktif').value === 'true';
        const kuotaJam = parseInt(document.getElementById('inp-user-kuota')?.value || '0', 10);
        
        if (!username || (!this.editingId && !password)) return Toast.error("Username dan Password wajib diisi");
        if (!Utils.isValidUsername(username, 3, 30)) return Toast.error("Username harus 3 - 30 karakter (hanya huruf, angka, _, -, .)");
        if (password && !Utils.isValidPassword(password, 6, 32)) return Toast.error("Password harus 6 - 32 karakter");
        if (nama_lengkap && nama_lengkap.length > 100) return Toast.error("Nama lengkap maksimal 100 karakter");
        if (isNaN(kuotaJam) || kuotaJam < 0 || kuotaJam > 720) return Toast.error("Kuota main bulanan harus antara 0 s/d 720 jam");

        const data = { 
            username, 
            nama_lengkap, 
            role, 
            aktif,
            kuota_main_bulanan: role === 'kasir' ? kuotaJam * 60 : 0
        };
        if (password) data.password = password;

        try {
            if (this.editingId) {
                await API.user.update(this.editingId, data);
                Toast.success("User diperbarui");
            } else {
                await API.user.create(data);
                Toast.success("User ditambahkan");
            }
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message || "Gagal menyimpan");
        }
    },
    });
})();
