(function () {
    'use strict';
    const C = (window.__TM_Catatan = window.__TM_Catatan || {});
    Object.assign(C, {
    notes: [],
    activeFilename: null,
    currentTitle: '',
    currentContent: '',
    isDirty: false,
    autoSaveTimer: null,
    autoSaveDelay: 1500, // 1.5 detik debounce auto-save
    mobileViewMode: 'editor', // 'editor' | 'list'
    _lastFingerprint: null,

    async init() {
        // Keyboard shortcut global Ctrl+S saat berada di tab catatan
        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                const tabCatatan = document.getElementById('tab-catatan');
                if (tabCatatan && !tabCatatan.classList.contains('hidden') && this.activeFilename) {
                    e.preventDefault();
                    this.saveCurrentNote(true);
                }
            }
        });
    },

    updateStats() {
        const statsEl = document.getElementById('note-stats-text');
        if (!statsEl) return;

        const text = this.currentContent || '';
        const charCount = text.length;
        const lineCount = text ? text.split('\n').length : 1;
        const words = text.trim().split(/\s+/).filter(w => w.length > 0);
        const wordCount = words.length;

        statsEl.textContent = `${wordCount} kata • ${charCount} karakter • ${lineCount} baris`;
    },

    setSaveStatus(status, customText = '') {
        const statusBtn = document.getElementById('note-save-status');
        const saveBtn = document.getElementById('btn-save-note');
        
        let state = 'saved';
        const s = String(status || '').toLowerCase();
        if (s.includes('ubah') || s.includes('ketik') || s.includes('dirty')) {
            state = 'dirty';
        } else if (s.includes('simpan...') || s.includes('muat') || s.includes('saving') || s.includes('loading')) {
            state = 'saving';
        } else if (s.includes('gagal') || s.includes('error')) {
            state = 'error';
        } else if (s.includes('belum') || s.includes('siap') || s.includes('ready')) {
            state = 'ready';
        } else {
            state = 'saved';
        }

        if (statusBtn) {
            if (state === 'saved') {
                statusBtn.className = 'px-3 py-1.5 lg:max-xl:px-3 lg:max-xl:py-1.5 xl:px-3.5 xl:py-1.5 rounded text-xs lg:max-xl:text-xs xl:text-sm font-semibold transition-all flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20';
                statusBtn.innerHTML = '<i class="fa-solid fa-check text-emerald-400 text-xs"></i><span>Tersimpan</span>';
                statusBtn.title = 'Semua perubahan tersimpan. Klik untuk menyimpan ulang.';
            } else if (state === 'dirty') {
                statusBtn.className = 'px-3 py-1.5 lg:max-xl:px-3 lg:max-xl:py-1.5 xl:px-3.5 xl:py-1.5 rounded text-xs lg:max-xl:text-xs xl:text-sm font-bold transition-all flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 cursor-pointer shadow-sm';
                statusBtn.innerHTML = '<i class="fa-solid fa-circle-dot text-amber-400 text-xs"></i><span>Ada Perubahan</span>';
                statusBtn.title = 'Ada perubahan belum tersimpan. Klik untuk Simpan (Ctrl+S)';
            } else if (state === 'saving') {
                statusBtn.className = 'px-3 py-1.5 lg:max-xl:px-3 lg:max-xl:py-1.5 xl:px-3.5 xl:py-1.5 rounded text-xs lg:max-xl:text-xs xl:text-sm font-semibold transition-all flex items-center gap-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20';
                statusBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-blue-400 text-xs"></i><span>Menyimpan...</span>';
                statusBtn.title = 'Sedang menyimpan catatan ke server...';
            } else if (state === 'error') {
                statusBtn.className = 'px-3 py-1.5 lg:max-xl:px-3 lg:max-xl:py-1.5 xl:px-3.5 xl:py-1.5 rounded text-xs lg:max-xl:text-xs xl:text-sm font-semibold transition-all flex items-center gap-1.5 bg-red-950/40 hover:bg-red-900/40 text-red-400 border border-red-800/60 cursor-pointer';
                statusBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-red-400 text-xs"></i><span>Gagal Simpan</span>';
                statusBtn.title = 'Gagal menyimpan. Klik untuk coba lagi.';
            } else { // ready
                statusBtn.className = 'px-3 py-1.5 lg:max-xl:px-3 lg:max-xl:py-1.5 xl:px-3.5 xl:py-1.5 rounded text-xs lg:max-xl:text-xs xl:text-sm font-semibold transition-all flex items-center gap-1.5 bg-neutral-900 text-neutral-500 border border-[#262626]';
                statusBtn.innerHTML = `<i class="fa-regular fa-file text-neutral-500 text-xs"></i><span>${window.Utils && Utils.escapeHtml ? Utils.escapeHtml(customText || 'Siap') : (customText || 'Siap')}</span>`;
                statusBtn.title = 'Belum ada berkas yang diedit';
            }
        }

        if (saveBtn) {
            if (state === 'saved') {
                saveBtn.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 lg:max-xl:py-2 xl:py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors flex items-center gap-2';
                saveBtn.innerHTML = '<i class="fa-solid fa-check text-xs"></i> <span>Tersimpan</span>';
            } else if (state === 'dirty') {
                saveBtn.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 lg:max-xl:py-2 xl:py-2 bg-amber-500 hover:bg-amber-400 text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors flex items-center gap-2 shadow-lg shadow-amber-500/20';
                saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk text-xs"></i> <span>Simpan Perubahan</span>';
            } else if (state === 'saving') {
                saveBtn.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 lg:max-xl:py-2 xl:py-2 bg-neutral-800 text-neutral-400 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded flex items-center gap-2 cursor-wait';
                saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i> <span>Menyimpan...</span>';
            } else if (state === 'error') {
                saveBtn.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 lg:max-xl:py-2 xl:py-2 bg-red-950/60 hover:bg-red-900/60 border border-red-800/60 text-red-300 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors flex items-center gap-2';
                saveBtn.innerHTML = '<i class="fa-solid fa-rotate text-xs"></i> <span>Coba Simpan Lagi</span>';
            } else { // ready
                saveBtn.className = 'px-3 lg:max-xl:px-3.5 xl:px-4 py-1.5 lg:max-xl:py-2 xl:py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-400 text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors flex items-center gap-2';
                saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk text-xs"></i> <span>Simpan</span>';
            }
        }
    },

    toggleMobileView() {
        const sidebar = document.getElementById('notes-sidebar-panel');
        const editor = document.getElementById('notes-editor-panel');
        const toggleIcon = document.getElementById('notes-mobile-toggle-icon');
        const toggleText = document.getElementById('notes-mobile-toggle-text');

        if (!sidebar || !editor) return;

        if (sidebar.classList.contains('hidden')) {
            // Tampilkan list
            sidebar.classList.remove('hidden');
            editor.classList.add('hidden');
            if (toggleIcon) toggleIcon.className = 'fa-solid fa-pen-to-square text-xs';
            if (toggleText) toggleText.textContent = 'Editor';
        } else {
            // Tampilkan editor
            sidebar.classList.add('hidden');
            editor.classList.remove('hidden');
            if (toggleIcon) toggleIcon.className = 'fa-solid fa-folder text-xs';
            if (toggleText) toggleText.textContent = 'Daftar';
        }
    },

    showEditorPanelMobile() {
        if (window.innerWidth >= 768) return;
        const sidebar = document.getElementById('notes-sidebar-panel');
        const editor = document.getElementById('notes-editor-panel');
        const toggleIcon = document.getElementById('notes-mobile-toggle-icon');
        const toggleText = document.getElementById('notes-mobile-toggle-text');

        if (sidebar && editor) {
            sidebar.classList.add('hidden');
            editor.classList.remove('hidden');
            if (toggleIcon) toggleIcon.className = 'fa-solid fa-folder text-xs';
            if (toggleText) toggleText.textContent = 'Daftar';
        }
    },

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    });
})();
