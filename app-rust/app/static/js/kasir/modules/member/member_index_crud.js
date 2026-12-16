// app/static/js/kasir/modules/member/crud.js

(function () {
    window.__TM_MemberCrud = {
    async add() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const data = {
            username: (get('modal-mem-user', 'inp-mem-user') || {}).value?.trim() || '',
            password: (get('modal-mem-pass', 'inp-mem-pass') || {}).value || '',
            nama_lengkap: (get('modal-mem-nama', 'inp-mem-nama') || {}).value?.trim() || '',
            email: (get('modal-mem-email', 'inp-mem-email') || {}).value?.trim() || '',
            no_hp: (get('modal-mem-nohp', 'inp-mem-nohp') || {}).value?.trim() || '',
            grup: (get('modal-mem-grup', 'inp-mem-grup') || {}).value || ''
        };
        if (!data.username || !data.password) return Toast.error('Username dan password wajib diisi');
        if (!Utils.isValidUsername(data.username, 3, 30)) return Toast.error('Username harus 3 - 30 karakter (hanya huruf, angka, _, -, .)');
        if (!Utils.isValidPassword(data.password, 4, 16)) return Toast.error('Password PIN harus 4 - 16 karakter');
        if (data.nama_lengkap && data.nama_lengkap.length > 100) return Toast.error('Nama lengkap maksimal 100 karakter');
        if (data.email && !Utils.isValidEmail(data.email)) return Toast.error('Format email tidak valid atau melebihi 120 karakter');
        if (data.no_hp && !Utils.isValidPhone(data.no_hp)) return Toast.error('Nomor HP tidak valid (8-16 digit angka)');

        try {
            await API.member.create(data);
            Toast.success(`Member ${data.username} berhasil didaftarkan`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async edit(id) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        try {
            const [memberResponse, grupData] = await Promise.all([
                API.member.get(id),
                API.grup.list()
            ]);
            const member = memberResponse.member || memberResponse.data || memberResponse;
            if (!member || member.error) return Toast.error('Member tidak ditemukan');
            const groups = grupData.grup || grupData.data || grupData || [];
            this.showEditModal(member, groups);
        } catch (err) {
            Toast.error('Gagal mengambil data untuk edit');
        }
    },

    async doEdit(id) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const namaEl = document.getElementById('edit-member-nama');
        const emailEl = document.getElementById('edit-member-email');
        const passEl = document.getElementById('edit-member-password');

        const data = {
            nama_lengkap: namaEl ? namaEl.value.trim() : '',
            email: emailEl ? emailEl.value.trim() : '',
            grup: document.getElementById('edit-member-grup')?.value || '',
        };
        const password = passEl ? passEl.value : '';
        if (password) {
            if (!Utils.isValidPassword(password, 4, 16)) {
                return Toast.error('Password baru harus 4 - 16 karakter');
            }
            data.password = password;
        }
        if (data.nama_lengkap && data.nama_lengkap.length > 100) return Toast.error('Nama lengkap maksimal 100 karakter');
        if (data.email && !Utils.isValidEmail(data.email)) return Toast.error('Format email tidak valid atau melebihi 120 karakter');

        try {
            await API.member.update(id, data);
            Toast.success('Berhasil diperbarui');
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async delete(id, username) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const target = (this.allMembers || []).find(x => x.id === id);
        if (username instanceof Event) username = null;
        const targetUsername = username || target?.username || `ID #${id}`;
        const message = `<div class="text-center"><p class="text-xs lg:text-base text-neutral-400 font-bold">Hapus permanen member <span class="font-mono text-neutral-100">${Utils.escapeHtml(targetUsername)}</span>? Riwayat sesi & transaksi tetap ada tanpa nama member.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.member.delete(id, targetUsername);
                Toast.success('Member berhasil dihapus');
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archive(id) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const message = '<div class="text-center"><p class="text-xs lg:text-base text-neutral-400 font-bold">Arsipkan member ini? Member dinonaktifkan, saldo & riwayat tetap utuh.</p></div>';
        Modal.confirm(message, async () => {
            try {
                await API.member.archive(id);
                Toast.success('Member diarsipkan');
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },
    closeModalSafe() {
        if (typeof Modal !== 'undefined') Modal.closeModal();
        document.body.style.overflow = '';
    },

    clearForm() {
        ['inp-mem-user', 'inp-mem-pass', 'inp-mem-nama', 'inp-mem-email', 'inp-mem-nohp'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    }
    };
})();
