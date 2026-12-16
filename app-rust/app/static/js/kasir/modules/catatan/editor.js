(function () {
    'use strict';
    const C = (window.__TM_Catatan = window.__TM_Catatan || {});
    Object.assign(C, {
    renderEmptyEditor() {
        this.activeFilename = null;
        this.currentTitle = '';
        this.currentContent = '';
        this.isDirty = false;

        const titleInput = document.getElementById('note-title-input');
        const contentEditor = document.getElementById('note-content-editor');
        const fileSize = document.getElementById('note-file-size');
        const pinBtn = document.getElementById('btn-pin-note');
        const dupBtn = document.getElementById('btn-duplicate-note');
        const delBtn = document.getElementById('btn-delete-note');
        const dlBtn = document.getElementById('btn-download-note');

        if (titleInput) titleInput.value = '';
        if (contentEditor) {
            contentEditor.value = '';
            contentEditor.disabled = true;
        }
        if (fileSize) fileSize.textContent = '0 B';
        if (pinBtn) pinBtn.disabled = true;
        if (dupBtn) dupBtn.disabled = true;
        if (delBtn) delBtn.disabled = true;
        if (dlBtn) dlBtn.disabled = true;
        this.updatePinButtonState(false);

        this.setSaveStatus('ready', 'Belum ada catatan');
        this.updateStats();
    },

    onTitleChange() {
        const titleInput = document.getElementById('note-title-input');
        if (!titleInput) return;
        this.currentTitle = titleInput.value;
        this.isDirty = true;
        this.setSaveStatus('dirty');
        this.triggerAutoSave();
    },

    onContentChange() {
        const contentEditor = document.getElementById('note-content-editor');
        if (!contentEditor) return;
        this.currentContent = contentEditor.value;
        this.isDirty = true;
        this.updateStats();
        this.setSaveStatus('dirty');
        this.triggerAutoSave();
    },

    triggerAutoSave() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }
        this.autoSaveTimer = setTimeout(() => {
            this.saveCurrentNote(false);
        }, this.autoSaveDelay);
    },

    async saveCurrentNote(manual = false) {
        if (!this.activeFilename) return;
        if (!this.isDirty && !manual) return;

        const titleInput = document.getElementById('note-title-input');
        const contentEditor = document.getElementById('note-content-editor');

        const title = titleInput ? titleInput.value.trim() : this.currentTitle;
        const content = contentEditor ? contentEditor.value : this.currentContent;

        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }

        this.setSaveStatus('saving');

        try {
            const res = await API.request(`/api/v1/kasir/notes/${encodeURIComponent(this.activeFilename)}`, {
                method: 'PUT',
                body: JSON.stringify({
                    title: title || 'Catatan Tanpa Judul',
                    content: content
                })
            });

            if (res && res.success && res.note) {
                this.isDirty = false;
                const oldFilename = this.activeFilename;
                this.activeFilename = res.note.filename;
                this.currentTitle = res.note.title;
                this.currentContent = res.note.content;

                const fileSize = document.getElementById('note-file-size');
                if (fileSize) fileSize.textContent = `${(res.note.size / 1024).toFixed(1)} KB`;

                this.setSaveStatus('saved');
                if (manual) {
                    Toast.success('Catatan berhasil disimpan');
                }

                // Update info di array lokal tanpa re-render penuh jika hanya isi berubah
                const existing = this.notes.find(n => n.filename === oldFilename);
                if (existing) {
                    existing.filename = res.note.filename;
                    existing.title = res.note.title;
                    existing.size = res.note.size;
                    existing.preview = content.slice(0, 160).trim();
                    existing.updated_at = res.note.updated_at;
                    if (res.note.is_pinned !== undefined) existing.is_pinned = res.note.is_pinned;
                }
                this.renderList();

                setTimeout(() => {
                    if (!this.isDirty) {
                        this.setSaveStatus('saved');
                    }
                }, 3000);
            }
        } catch (err) {
            this.setSaveStatus('error');
            Toast.error('Gagal menyimpan catatan: ' + err.message);
        }
    },

    handleEditorKeydown(e) {
        // Izinkan indentasi Tab pada textarea
        if (e.key === 'Tab') {
            e.preventDefault();
            const textarea = e.target;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            textarea.value = textarea.value.substring(0, start) + "\t" + textarea.value.substring(end);
            textarea.selectionStart = textarea.selectionEnd = start + 1;
            this.onContentChange();
        }
    },
    });
})();
