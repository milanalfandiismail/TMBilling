// app/static/js/kasir/modules/settings/migration_events.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns.init = async function (self) {
        // Listener dipasang sekali di DOMContentLoaded; init() hanya memuat data.
        await self.load();
  };

  ns._calcPageSize = function (self) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w < 768) return 5;
        if (w < 1024) return 8;
        if (w >= 1440 && h >= 1000) return 14;
        return 10;
  };

  ns._setupResizeListener = function (self) {
        window.addEventListener('resize', () => {
            const newSize = self._calcPageSize();
            if (newSize !== self._pageSize) {
                self._pageSize = newSize;
                self.renderHistoryPage();
            }
            // Auto sync mobile vs desktop layout visibility
            if (window.innerWidth >= 768) {
                const colStatus = document.getElementById('migration-col-status');
                const colHistory = document.getElementById('migration-col-history');
                if (colStatus) colStatus.classList.remove('hidden');
                if (colHistory) colHistory.classList.remove('hidden');
            } else {
                self.switchMobileView(self._mobileView || 'status');
            }
        });
  };

  ns._setupSearch = function (self) {
        const searchInput = document.getElementById('migration-search-input');
        if (!searchInput) return;

        searchInput.addEventListener('input', (e) => {
            self._searchQuery = (e.target.value || '').toLowerCase().trim();
            self._currentPage = 1;
            self.renderHistoryPage();
        });
  };

  ns._setupDropzone = function (self) {
        const dropzone = document.getElementById('migration-dropzone');
        if (!dropzone) return;

        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('border-emerald-500', 'bg-[#121212]');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('border-emerald-500', 'bg-[#121212]');
            }, false);
        });

        dropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files && files.length > 0) {
                const input = document.getElementById('migration-file-input');
                if (input) {
                    input.files = files;
                    self.previewFile(input);
                }
            }
        }, false);
  };

  ns._setupModalEvents = function (self) {
        const modal = document.getElementById('modal-migration-detail');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) self.closeDetail();
            });
        }
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') self.closeDetail();
        });
  };

  ns.prevPage = function (self) {
        if (self._currentPage > 1) {
            self._currentPage--;
            self.renderHistoryPage();
        }
  };

  ns.nextPage = function (self) {
        const filtered = self._getFilteredHistory();
        const totalPages = Math.max(1, Math.ceil(filtered.length / self._pageSize));
        if (self._currentPage < totalPages) {
            self._currentPage++;
            self.renderHistoryPage();
        }
  };

  ns.previewFile = function (self, input) {
        const file = input.files[0];
        if (!file) return;
        self._selectedFile = file;

        const preview = document.getElementById('migration-file-preview');
        const nameEl = document.getElementById('migration-file-name');
        const btn = document.getElementById('migration-upload-btn');

        if (preview) preview.classList.remove('hidden');
        if (nameEl) nameEl.textContent = `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;

        if (btn) {
            btn.disabled = false;
            btn.className = 'w-full py-2 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer';
        }
  };

  ns.clearSelectedFile = function (self, e) {
        if (e) e.stopPropagation();
        self._selectedFile = null;
        const input = document.getElementById('migration-file-input');
        if (input) input.value = '';

        const preview = document.getElementById('migration-file-preview');
        const btn = document.getElementById('migration-upload-btn');

        if (preview) preview.classList.add('hidden');
        if (btn) {
            btn.disabled = true;
            btn.className = 'w-full py-2 bg-neutral-800 text-neutral-500 text-xs font-bold rounded cursor-not-allowed transition-colors flex items-center justify-center gap-1.5 shadow-sm';
        }
  };
})();
