(function () {
    window.__TM_UserParts = window.__TM_UserParts || {};
    Object.assign(window.__TM_UserParts, {
    async edit(id) {
        try {
            const u = await API.user.get(id);
            this.showFormModal(u);
        } catch (err) {
            Toast.error("Gagal load data: " + err.message);
        }
    },

    async delete(id, username) {
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-300 font-semibold mb-1">Hapus permanen akun <span class="text-neutral-100 font-bold font-mono">${Utils.escapeHtml(username)}</span>?</p><p class="text-[11px] sm:text-xs text-neutral-500">Transaksi tetap tersimpan tanpa nama kasir. User dengan riwayat shift tetap ditolak.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.user.delete(id, username);
                Toast.success("User dihapus");
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archive(id) {
        const message = '<div class="text-center"><p class="text-xs sm:text-sm text-neutral-300 font-semibold mb-1">Arsipkan akun ini?</p><p class="text-[11px] sm:text-xs text-neutral-500">Akun dinonaktifkan, tidak bisa login, riwayat tetap utuh.</p></div>';
        Modal.confirm(message, async () => {
            try {
                await API.user.archive(id);
                Toast.success("User diarsipkan");
                this.load();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    async resetKuota(id, username) {
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-300 font-semibold mb-1">Reset kuota bermain <span class="text-neutral-100 font-bold font-mono">${Utils.escapeHtml(username)}</span>?</p><p class="text-[11px] sm:text-xs text-neutral-500">Sisa kuota akan dikembalikan ke kuota bulanan penuh.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.user.resetKuota(id);
                Toast.success("Kuota bermain berhasil di-reset");
                this.load();
            } catch (err) {
                Toast.error(err.message || "Gagal me-reset kuota");
            }
        });
    }
    });
})();
