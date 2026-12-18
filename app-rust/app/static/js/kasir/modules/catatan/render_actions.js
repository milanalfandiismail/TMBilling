(function () {
    'use strict';
    const C = (window.__TM_Catatan = window.__TM_Catatan || {});
    Object.assign(C, {
    renderList() {
        const container = document.getElementById('notes-list-container');
        const countBadge = document.getElementById('notes-count-badge');
        const filterBadge = document.getElementById('notes-filter-badge');
        if (!container) return;

        const searchInput = document.getElementById('notes-search-input');
        const clearBtn = document.getElementById('notes-search-clear-btn');
        const filterText = searchInput ? searchInput.value.toLowerCase().trim() : '';

        if (clearBtn) {
            if (filterText) clearBtn.classList.remove('hidden');
            else clearBtn.classList.add('hidden');
        }

        const filtered = this.notes.filter(n => {
            if (!filterText) return true;
            return (n.title && n.title.toLowerCase().includes(filterText)) || 
                   (n.preview && n.preview.toLowerCase().includes(filterText));
        });

        if (countBadge) {
            countBadge.textContent = `${filtered.length} Catatan`;
        }
        if (filterBadge) {
            filterBadge.textContent = filterText ? `dari ${this.notes.length} total` : 'Berkas .txt';
        }

        if (filtered.length === 0) {
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center h-48 text-neutral-500 text-xs text-center p-4 space-y-2">
                    <i class="fa-solid ${filterText ? 'fa-magnifying-glass' : 'fa-note-sticky'} text-neutral-600 text-2xl mb-1"></i>
                    <p class="text-xs lg:text-sm font-bold text-neutral-400 uppercase tracking-wider">${filterText ? 'Catatan Tidak Ditemukan' : 'Belum Ada Catatan'}</p>
                    <p class="text-[9px] lg:text-xs text-neutral-500">${filterText ? 'Klik tombol ✕ untuk mereset filter' : 'Klik tombol "+ Catatan Baru" di atas'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filtered.map(note => {
            const isActive = note.filename === this.activeFilename;
            const isPinned = !!note.is_pinned;
            const activeClass = isActive 
                ? 'bg-[#171717] border-neutral-500 text-white shadow-sm' 
                : 'bg-[#050505] border-[#1c1c1c] text-neutral-300 hover:bg-[#121212] hover:border-[#262626]';

            const cleanTitle = (note.title || '').replace(/\.txt$/i, '');
            const previewText = note.preview ? note.preview.replace(/\n/g, ' ') : '(Catatan kosong)';
            const sizeKb = (note.size / 1024).toFixed(1);

            return `
                <div  data-on-click="Catatan.selectNote" data-on-click-args='${JSON.stringify([encodeURIComponent(note.filename)]).split("'").join("&#39;")}'
                    class="p-3.5 rounded border cursor-pointer transition-colors ${activeClass} flex flex-col gap-2 relative group">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2 flex-1 min-w-0">
                            ${isPinned ? '<i class="fa-solid fa-thumbtack text-amber-400 text-xs shrink-0" title="Disematkan ke posisi paling atas"></i>' : ''}
                            <h4 class="text-xs lg:text-sm font-bold truncate flex-1 min-w-0 ${isPinned ? 'text-amber-200' : 'text-neutral-200'}">${this.escapeHtml(cleanTitle)}</h4>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <span class="text-[10px] lg:text-xs font-mono text-neutral-500">${sizeKb} KB</span>
                            <button  data-on-click="Catatan.togglePinNote" data-on-click-args='${JSON.stringify([encodeURIComponent(note.filename)]).split("'").join("&#39;")}' data-on-click-stop
                                class="p-1 rounded hover:bg-neutral-800 text-neutral-500 hover:text-amber-400 transition-colors shrink-0"
                                title="${isPinned ? 'Lepas sematan' : 'Sematkan ke posisi atas'}">
                                <i class="fa-solid fa-thumbtack text-xs ${isPinned ? 'text-amber-400' : 'opacity-25 hover:opacity-100'}"></i>
                            </button>
                        </div>
                    </div>
                    <p class="text-xs text-neutral-400 line-clamp-2 leading-relaxed font-sans">${this.escapeHtml(previewText)}</p>
                    <div class="flex items-center justify-between text-[10px] lg:text-xs text-neutral-500 pt-1.5 border-t border-[#1c1c1c]">
                        <span class="flex items-center gap-1"><i class="fa-regular fa-clock text-[10px]"></i> ${note.updated_at || '-'}</span>
                        ${isPinned ? '<span class="text-amber-400 font-bold uppercase text-[9px] tracking-wider">Disematkan</span>' : ''}
                    </div>
                </div>
            `;
        }).join('');
    },

    filterNotes() {
        this.renderList();
    },

    clearSearch() {
        const searchInput = document.getElementById('notes-search-input');
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
        this.renderList();
    },

    async togglePinCurrentNote() {
        if (!this.activeFilename) {
            Toast.warning('Pilih catatan terlebih dahulu');
            return;
        }
        await this.togglePinNote(encodeURIComponent(this.activeFilename));
    },

    async togglePinNote(encodedFilename) {
        const filename = decodeURIComponent(encodedFilename);
        try {
            const res = await API.request(`/api/v1/kasir/notes/${encodeURIComponent(filename)}/pin`, {
                method: 'POST'
            });
            if (res && res.success && res.result) {
                const isPinned = res.result.is_pinned;
                const note = this.notes.find(n => n.filename === filename);
                if (note) {
                    note.is_pinned = isPinned;
                }

                // Urutkan: Pinned selalu di atas, lalu timestamp terbaru
                this.notes.sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (b.updated_timestamp - a.updated_timestamp));

                if (this.activeFilename === filename) {
                    this.updatePinButtonState(isPinned);
                }
                this.renderList();
                Toast.success(isPinned ? 'Catatan disematkan ke posisi teratas' : 'Sematan catatan dilepas');
            }
        } catch (err) {
            Toast.error('Gagal mengubah status sematan: ' + err.message);
        }
    },

    updatePinButtonState(isPinned) {
        const pinBtn = document.getElementById('btn-pin-note');
        const pinIcon = document.getElementById('btn-pin-icon');
        if (!pinBtn) return;
        if (isPinned) {
            pinBtn.className = 'p-2.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-400 transition-colors shrink-0 flex items-center justify-center shadow-sm';
            pinBtn.title = 'Lepas sematan catatan ini';
            if (pinIcon) pinIcon.className = 'fa-solid fa-thumbtack text-xs lg:text-sm text-amber-400';
        } else {
            pinBtn.className = 'p-2.5 rounded bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-400 hover:text-amber-400 transition-colors shrink-0 flex items-center justify-center';
            pinBtn.title = 'Sematkan catatan ini ke posisi paling atas';
            if (pinIcon) pinIcon.className = 'fa-solid fa-thumbtack text-xs lg:text-sm opacity-60 hover:opacity-100';
        }
        pinBtn.disabled = false;
    },

    openDeleteModal() {
        if (!this.activeFilename) {
            Toast.warning('Pilih catatan yang ingin dihapus');
            return;
        }

        const modal = document.getElementById('notes-delete-modal');
        const filenameEl = document.getElementById('notes-delete-filename');
        if (filenameEl) {
            const displayName = this.currentTitle ? (this.currentTitle.endsWith('.txt') ? this.currentTitle : `${this.currentTitle}.txt`) : (this.activeFilename || '');
            filenameEl.textContent = displayName;
        }
        if (modal) modal.classList.remove('hidden');
    },

    closeDeleteModal() {
        const modal = document.getElementById('notes-delete-modal');
        if (modal) modal.classList.add('hidden');
    },

    downloadCurrentNote() {
        if (!this.activeFilename) {
            Toast.warning('Pilih catatan terlebih dahulu');
            return;
        }
        const downloadUrl = `/api/v1/kasir/notes/${encodeURIComponent(this.activeFilename)}/download`;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = this.activeFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        Toast.info(`Mengunduh ${this.activeFilename}...`);
    },
    });
})();
