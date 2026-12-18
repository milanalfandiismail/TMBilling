// app/static/js/kasir/modules/game/game_tags_crud_submit.js
// ==================== IMAGE CANVAS CROPPER & ZOOM (3:4 RATIO) ====================
(function () {
    const ns = window.__TM_GameTagsCrudParts = window.__TM_GameTagsCrudParts || {};
    ns.submit = {
    async getCroppedBlob() {
        const canvas = document.getElementById('cropper-canvas');
        if (!canvas || !this.cropperState.image) return null;

        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                resolve(blob);
            }, 'image/jpeg', 0.90);
        });
    },

    // ==================== SUBMIT & DELETE ====================

    async browseLauncherPath() {
        const btn = document.getElementById('btn-browse-game-path');
        const input = document.getElementById('form-game-path');
        if (btn) btn.disabled = true;
        try {
            const res = await API.request('/api/v1/kasir/game/browse-path', { method: 'POST' });
            if (res && res.success && res.path && input) {
                input.value = res.path;
            } else if (res && !res.success && res.error) {
                Toast.error(res.error);
            }
        } catch (err) {
            console.error(err);
            Toast.error(err?.message || 'Gagal membuka file picker');
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    async handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('form-game-id').value;
        const nama = document.getElementById('form-game-nama').value.trim();
        const exePath = document.getElementById('form-game-path').value.trim();

        if (!nama || nama.length < 2 || nama.length > 100) {
            Toast.error('Nama game/aplikasi harus antara 2 sampai 100 karakter');
            return;
        }
        if (exePath.length > 255) {
            Toast.error('Lokasi file (exe_path) maksimal 255 karakter');
            return;
        }

        const saveBtn = document.getElementById('btn-save-game');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="animate-spin inline-block mr-1">↻</span> Menyimpan...';
        }

        try {
            const form = new FormData();
            form.append('nama', nama);
            form.append('tipe', document.getElementById('form-game-tipe').value);
            form.append('kategori', this.selectedCategories.join(', '));
            form.append('exe_path', exePath);
            form.append('argumen', document.getElementById('form-game-argumen').value.trim());
            form.append('aktif', document.getElementById('form-game-aktif').checked);
            
            // Handle Cropped Image Blob or Hapus Icon
            if (this.cropperState.isImageModified && this.cropperState.image) {
                const blob = await this.getCroppedBlob();
                if (blob) {
                    form.append('icon', blob, 'cover.jpg');
                }
            } else if (this.cropperState.isImageModified && !this.cropperState.image) {
                form.append('hapus_icon', 'true');
            }

            const url = id ? `/api/v1/kasir/game/${id}` : '/api/v1/kasir/game/';
            
            const res = await API.request(url, {
                method: 'POST',
                body: form
            }, true); // isFormData=true

            if (res.success) {
                Toast.success(res.message);
                this.closeModal();
                this.fetchGames();
            } else {
                Toast.error(res.error || 'Gagal menyimpan data');
            }
        } catch (err) {
            console.error(err);
            Toast.error('Terjadi kesalahan jaringan');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Simpan';
            }
        }
    },

    async deleteGame(id, nama) {
        const message = `<div class="text-center"><p class="text-xs text-neutral-300 font-semibold">Hapus permanen game <span class="font-mono text-neutral-100">${Utils.escapeHtml(nama)}</span>?</p><p class="text-[11px] text-neutral-500">Ikon dan entri katalog ikut terhapus.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                const res = await API.request(`/api/v1/kasir/game/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm: nama }) });
                if (res.success) {
                    Toast.success(res.message);
                    this.fetchGames();
                } else {
                    Toast.error(res.error || 'Gagal menghapus');
                }
            } catch (e) {
                Toast.error('Terjadi kesalahan jaringan');
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archiveGame(id) {
        const message = '<div class="text-center"><p class="text-xs text-neutral-300 font-semibold">Arsipkan game ini?</p><p class="text-[11px] text-neutral-500">Game disembunyikan dari katalog klien, data tetap utuh.</p></div>';
        Modal.confirm(message, async () => {
            try {
                const res = await API.request(`/api/v1/kasir/game/${id}/archive`, { method: 'POST' });
                if (res.success) {
                    Toast.success(res.message);
                    this.fetchGames();
                } else {
                    Toast.error(res.error || 'Gagal mengarsipkan');
                }
            } catch (e) {
                Toast.error('Terjadi kesalahan jaringan');
            }
        });
    },
    };
})();
