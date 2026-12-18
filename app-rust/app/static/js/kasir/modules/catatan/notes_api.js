(function () {
    'use strict';
    const C = (window.__TM_Catatan = window.__TM_Catatan || {});
    Object.assign(C, {
    async loadNotes(preserveSelection = true, isSilent = false) {
        const container = document.getElementById('notes-list-container');
        if (container && !isSilent && (!this.notes || this.notes.length === 0) && typeof Skeleton !== 'undefined') {
            container.innerHTML = Skeleton.notesList(5);
        }

        try {
            const res = await API.request('/api/v1/kasir/notes');
            if (res && res.success) {
                const fetchedNotes = res.notes || [];
                const newFingerprint = JSON.stringify(fetchedNotes.map(n => ({ f: n.filename, p: n.is_pinned, m: n.modified })));
                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }
                this._lastFingerprint = newFingerprint;

                this.notes = fetchedNotes;
                this.renderList();

                if (this.notes.length > 0) {
                    if (!preserveSelection || !this.activeFilename || !this.notes.some(n => n.filename === this.activeFilename)) {
                        if (!this.isDirty) {
                            this.selectNote(this.notes[0].filename);
                        }
                    }
                } else if (!this.isDirty) {
                    this.renderEmptyEditor();
                }
            }
        } catch (err) {
            if (!isSilent) {
                console.error('[Catatan] Gagal memuat catatan:', err);
                if (container) {
                    // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                    container.innerHTML = `
                        <div class="p-4 text-center text-xs text-red-400">
                            Gagal memuat catatan: ${Utils.escapeHtml(err.message || 'Kesalahan jaringan')}
                        </div>
                    `;
                }
            }
        }
    },

    refreshLive() {
        if (App.currentTab !== 'catatan') return;
        return this.loadNotes(true, true);
    },

    async selectNote(encodedFilename) {
        const filename = decodeURIComponent(encodedFilename);
        if (this.isDirty && this.activeFilename && this.activeFilename !== filename) {
            // Simpan catatan yang sedang aktif sebelum berganti
            await this.saveCurrentNote(false);
        }

        this.activeFilename = filename;
        this.setSaveStatus('saving', 'Memuat...');

        try {
            const res = await API.request(`/api/v1/kasir/notes/${encodeURIComponent(filename)}`);
            if (res && res.success && res.note) {
                const note = res.note;
                const cleanTitle = (note.title || '').replace(/\.txt$/i, '');
                this.currentTitle = cleanTitle;
                this.currentContent = note.content;
                this.isDirty = false;

                const titleInput = document.getElementById('note-title-input');
                const contentEditor = document.getElementById('note-content-editor');
                const fileSize = document.getElementById('note-file-size');

                if (titleInput) titleInput.value = cleanTitle;
                if (contentEditor) {
                    contentEditor.value = note.content;
                    contentEditor.disabled = false;
                }
                if (fileSize) fileSize.textContent = `${(note.size / 1024).toFixed(1)} KB`;

                const dupBtn = document.getElementById('btn-duplicate-note');
                const delBtn = document.getElementById('btn-delete-note');
                const dlBtn = document.getElementById('btn-download-note');
                if (dupBtn) dupBtn.disabled = false;
                if (delBtn) delBtn.disabled = false;
                if (dlBtn) dlBtn.disabled = false;
                this.updatePinButtonState(!!note.is_pinned);

                this.setSaveStatus('saved');
                this.updateStats();
                this.renderList();

                // Pada tampilan mobile, alihkan fokus ke editor
                if (window.innerWidth < 768) {
                    this.showEditorPanelMobile();
                }
            }
        } catch (err) {
            Toast.error('Gagal membuka catatan: ' + err.message);
            this.setSaveStatus('error');
        }
    },

    async createNewNote() {
        const defaultTitle = `Catatan ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`;
        try {
            const res = await API.request('/api/v1/kasir/notes', {
                method: 'POST',
                body: JSON.stringify({
                    title: defaultTitle,
                    content: ''
                })
            });

            if (res && res.success && res.note) {
                Toast.success('Catatan baru berhasil dibuat');
                await this.loadNotes(false);
                this.selectNote(res.note.filename);

                const titleInput = document.getElementById('note-title-input');
                if (titleInput) {
                    titleInput.focus();
                    titleInput.select();
                }
            }
        } catch (err) {
            Toast.error('Gagal membuat catatan baru: ' + err.message);
        }
    },

    async duplicateCurrentNote() {
        if (!this.activeFilename) {
            Toast.warning('Pilih catatan yang ingin diduplikasi');
            return;
        }

        try {
            const res = await API.request(`/api/v1/kasir/notes/${encodeURIComponent(this.activeFilename)}/duplicate`, {
                method: 'POST'
            });

            if (res && res.success && res.note) {
                Toast.success(`Salinan dibuat: "${Utils.escapeHtml(res.note.title)}"`);
                await this.loadNotes(false);
                this.selectNote(res.note.filename);
            }
        } catch (err) {
            Toast.error('Gagal menduplikasi catatan: ' + err.message);
        }
    },

    async confirmDeleteNote() {
        if (!this.activeFilename) return;
        const title = this.currentTitle || this.activeFilename;
        const filenameToDelete = this.activeFilename;
        this.closeDeleteModal();

        try {
            const res = await API.request(`/api/v1/kasir/notes/${encodeURIComponent(filenameToDelete)}`, {
                method: 'DELETE'
            });

            if (res && res.success) {
                Toast.success(`Catatan "${title}" berhasil dihapus`);
                this.activeFilename = null;
                await this.loadNotes(false);
            }
        } catch (err) {
            Toast.error('Gagal menghapus catatan: ' + err.message);
        }
    },
    });
})();
