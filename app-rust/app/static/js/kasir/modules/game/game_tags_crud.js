Object.assign(GameManagement, {
    renderSelectedCategoryTags() {
        const container = document.getElementById('selected-category-tags');
        const countBadge = document.getElementById('selected-count-badge');
        if (!container) return;

        if (this.selectedCategories.length === 0) {
            container.innerHTML = '<span class="text-[11px] text-neutral-600 italic px-1" id="category-placeholder-text">Klik pil di bawah atau ketik tag...</span>';
            if (countBadge) countBadge.textContent = '0 terpilih';
            return;
        }

        if (countBadge) countBadge.textContent = `${this.selectedCategories.length} terpilih`;

        let html = '';
        this.selectedCategories.forEach(tag => {
            html += `
                <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold">
                    <span>${Utils.escapeHtml(tag)}</span>
                    <button type="button"  data-on-click="GameManagement.removeCategoryTag" data-on-click-args='${JSON.stringify([tag]).split("'").join("&#39;")}' class="text-emerald-400/70 hover:text-emerald-200 hover:bg-emerald-500/20 rounded px-1 leading-none transition-colors">
                        ×
                    </button>
                </span>
            `;
        });
        container.innerHTML = html;
    },

    renderCategoryQuickPills() {
        const container = document.getElementById('category-quick-pills');
        if (!container) return;

        let html = '';
        this.categories.forEach(c => {
            const isSelected = this.selectedCategories.includes(c.nama);
            const activeClass = isSelected 
                ? 'bg-emerald-500 text-black font-bold shadow-sm' 
                : 'bg-[#141414] hover:bg-[#202020] text-neutral-300 border border-[#222]';
            html += `
                <button type="button"  data-on-click="GameManagement.toggleCategoryPill" data-on-click-args='${JSON.stringify([c.nama]).split("'").join("&#39;")}'
                    class="px-2 py-0.5 rounded text-[10px] transition-all flex items-center gap-1 ${activeClass}">
                    <span>${Utils.escapeHtml(c.nama)}</span>
                    ${isSelected ? '<span>✓</span>' : '<span>+</span>'}
                </button>
            `;
        });
        container.innerHTML = html || '<span class="text-[10px] text-neutral-600">Belum ada kategori master.</span>';
    },

    toggleCategoryPill(nama) {
        if (this.selectedCategories.includes(nama)) {
            this.removeCategoryTag(nama);
        } else {
            this.addCategoryTag(nama);
        }
    },

    addCategoryTag(nama) {
        const trimmed = nama.trim();
        if (!trimmed) return;
        if (!this.selectedCategories.includes(trimmed)) {
            this.selectedCategories.push(trimmed);
            this.renderSelectedCategoryTags();
            this.renderCategoryQuickPills();
        }
    },

    removeCategoryTag(nama) {
        this.selectedCategories = this.selectedCategories.filter(t => t !== nama);
        this.renderSelectedCategoryTags();
        this.renderCategoryQuickPills();
    },

    handleCustomTagKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.addCustomTagFromInput();
        }
    },

    addCustomTagFromInput() {
        const input = document.getElementById('custom-tag-input');
        if (!input) return;
        const val = input.value.trim();
        if (val) {
            // Support comma separated input in custom tag
            val.split(',').forEach(tag => {
                if (tag.trim()) this.addCategoryTag(tag.trim());
            });
            input.value = '';
        }
    },

    // ==================== IMAGE CANVAS CROPPER & ZOOM (3:4 RATIO) ====================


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

    // ==================== LIGHTBOX FULLSCREEN PREVIEW ====================
    previewFromModal() {
        const canvas = document.getElementById('cropper-canvas');
        if (!canvas || !this.cropperState.image) return;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        const rawNama = document.getElementById('form-game-nama')?.value?.trim();
        const nama = rawNama || "Preview Cover Art";
        const tipe = document.getElementById('form-game-tipe')?.value || "game";
        const kategori = this.selectedCategories.join(', ');
        this.openLightbox(dataUrl, nama, tipe, kategori);
    },

    openLightbox(iconUrl, nama, tipe, kategori, evt) {
        evt?.stopPropagation();
        const modal = document.getElementById("game-lightbox-modal");
        const img = document.getElementById("game-lightbox-img");
        const title = document.getElementById("game-lightbox-title");
        const badge = document.getElementById("game-lightbox-badge");
        const katSpan = document.getElementById("game-lightbox-kategori");
        if (!modal || !img) return;

        img.src = iconUrl;
        if (title) title.textContent = nama || "Cover Art";
        
        const isApp = (tipe || 'game').toLowerCase() === 'aplikasi';
        if (badge) {
            badge.textContent = isApp ? 'Aplikasi' : 'Game';
            badge.className = isApp 
                ? 'px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold rounded-lg uppercase tracking-wider'
                : 'px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-lg uppercase tracking-wider';
        }

        if (katSpan) {
            katSpan.textContent = kategori ? `Genre / Kategori: ${kategori}` : '';
        }

        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";

        if (!this._lightboxEscBound) {
            this._lightboxEscBound = true;
            document.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && !modal.classList.contains("hidden")) {
                    this.closeLightbox();
                }
            });
        }
    },

    closeLightbox() {
        const modal = document.getElementById("game-lightbox-modal");
        if (modal) {
            modal.classList.add("hidden");
            const img = document.getElementById("game-lightbox-img");
            if (img) img.src = "";
            document.body.style.overflow = "";
        }
    }
});

const KategoriManagement = {
    openModal() {
        this.renderTable();
        document.getElementById('kategori-modal').classList.remove('hidden');
    },
    
    closeModal() {
        document.getElementById('kategori-modal').classList.add('hidden');
    },
    
    renderTable() {
        const tbody = document.getElementById('kategori-table-body');
        const empty = document.getElementById('kategori-empty');
        if (GameManagement.categories.length === 0) {
            tbody.innerHTML = '';
            empty.classList.remove('hidden');
            return;
        }
        
        empty.classList.add('hidden');
        let html = '';
        GameManagement.categories.forEach(c => {
            html += `
                <tr class="hover:bg-[#121212] transition-colors block lg:table-row py-3 lg:py-0 border-b border-[#1c1c1c] last:border-b-0 lg:border-b-0">
                    <td class="px-3 lg:max-xl:px-4 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-3 font-bold text-neutral-200 block lg:table-cell text-left text-xs lg:max-xl:text-xs xl:text-base">${Utils.escapeHtml(c.nama)}</td>
                    <td class="px-3 lg:max-xl:px-4 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-3 text-right block lg:table-cell">
                        <div class="flex justify-end gap-1.5 mt-2 lg:mt-0">
                            <button  data-on-click="KategoriManagement.delete" data-on-click-args='${JSON.stringify([c.id, c.nama]).split("'").join("&#39;")}' class="w-7 h-7 lg:max-xl:w-7 lg:max-xl:h-7 xl:w-8 xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center" title="Hapus">
                                <svg class="w-3.5 h-3.5 lg:max-xl:w-3.5 lg:max-xl:h-3.5 xl:w-4 xl:h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    },
    
    async addKategori(e) {
        e.preventDefault();
        const input = document.getElementById('form-kategori-nama');
        const nama = input.value.trim();
        if (!nama) return;
        try {
            const res = await API.request('/api/v1/kasir/game/kategori', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nama })
            });
            if (res.success) {
                Toast.success(res.message);
                input.value = '';
                await GameManagement.fetchCategories();
                this.renderTable();
            } else {
                Toast.error(res.error);
            }
        } catch (err) {
            Toast.error('Terjadi kesalahan');
        }
    },
    
    async delete(id, nama) {
        if (!confirm(`Hapus kategori "${nama}"?`)) return;
        try {
            const res = await API.request(`/api/v1/kasir/game/kategori/${id}`, { method: 'DELETE' });
            if (res.success) {
                Toast.success(res.message);
                await GameManagement.fetchCategories();
                this.renderTable();
            } else {
                Toast.error(res.error);
            }
        } catch (err) {
            Toast.error('Terjadi kesalahan');
        }
    }
};

window.KategoriManagement = KategoriManagement;
