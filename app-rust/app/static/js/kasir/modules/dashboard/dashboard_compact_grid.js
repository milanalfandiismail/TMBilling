// app/static/js/kasir/modules/dashboard/dashboard_compact_grid.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    Object.assign(parts, {
    _getGridSize(grup) {
        try {
            var s = localStorage.getItem('map_grid_' + grup);
            if (s) {
                var p = JSON.parse(s);
                return { cols: p.c || 12, rows: p.r || 7 };
            }
        } catch (e) { }
        return { cols: 12, rows: 7 };
    },

    _setGridSize(grup, cols, rows) {
        try {
            localStorage.setItem('map_grid_' + grup, JSON.stringify({ c: cols, r: rows }));
        } catch (e) { }
    },

    _getScreenCapacity() {
        const w = window.innerWidth;
        if (w >= 1536) return 12; // 2xl
        if (w >= 1280) return 10; // xl
        if (w >= 1024) return 8;  // lg
        if (w >= 768) return 6;   // md
        return 4; // sm / mobile fallback
    },

    updateGroupSlideUI(grupKey, animate = false) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const currentPage = Math.min(totalPages, Math.max(1, this._groupPages[grupKey] || 1));
        this._groupPages[grupKey] = currentPage;

        const offset = (currentPage - 1) * capacity;
        const startCol = offset + 1;
        const endCol = Math.min(cols, currentPage * capacity);

        const viewport = document.querySelector(`.manual-grid-viewport[data-grup="${grupKey}"]`);
        if (!viewport) return;
        const grid = viewport.querySelector(`.manual-grid-container[data-grup="${grupKey}"]`);
        if (!grid) return;

        const compStyle = window.getComputedStyle(viewport);
        const padLeft = parseFloat(compStyle.paddingLeft) || 0;
        const padRight = parseFloat(compStyle.paddingRight) || 0;
        const innerWidth = viewport.clientWidth - padLeft - padRight;
        if (innerWidth <= 0) return;

        if (totalPages > 1) {
            const gap = 8;
            const colWidth = (innerWidth - ((capacity - 1) * gap)) / capacity;
            const totalGridWidth = (cols * colWidth) + ((cols - 1) * gap);
            const translateX = -(offset * (colWidth + gap));

            grid.style.transition = animate ? 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)' : 'none';
            grid.style.width = totalGridWidth + 'px';
            grid.style.gridTemplateColumns = `repeat(${cols}, ${colWidth}px)`;
            grid.style.transform = `translateX(${translateX}px)`;
        } else {
            grid.style.transition = 'none';
            grid.style.width = '100%';
            grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
            grid.style.transform = 'none';
        }

        const colNav = document.getElementById(`group-col-nav-${grupKey}`);
        if (colNav) {
            colNav.style.display = (totalPages > 1) ? 'flex' : 'none';
        }

        const prevBtn = document.getElementById(`group-prev-btn-${grupKey}`);
        const nextBtn = document.getElementById(`group-next-btn-${grupKey}`);
        const navLabel = document.getElementById(`group-nav-label-${grupKey}`);
        const navDots = document.getElementById(`group-nav-dots-${grupKey}`);

        if (prevBtn) {
            prevBtn.disabled = (currentPage <= 1);
            if (currentPage <= 1) {
                prevBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-600 cursor-not-allowed bg-transparent';
            } else {
                prevBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer';
            }
        }
        if (nextBtn) {
            nextBtn.disabled = (currentPage >= totalPages);
            if (currentPage >= totalPages) {
                nextBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-600 cursor-not-allowed bg-transparent';
            } else {
                nextBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer';
            }
        }
        if (navLabel) {
            navLabel.innerHTML = `Bagian Denah: Kolom <strong class="text-neutral-100">${Number(startCol)}–${Number(endCol)}</strong> dari <strong class="text-neutral-100">${Number(cols)}</strong> <span class="text-neutral-500 font-normal hidden sm:inline">(Hal ${Number(currentPage)}/${Number(totalPages)})</span>`;
        }
        if (navDots) {
            let dotsHtml = '';
            for (let p = 1; p <= totalPages; p++) {
                const isActive = (p === currentPage);
                dotsHtml += `
                    <button  data-on-click="CompactGrid.goToColPage" data-on-click-args='${JSON.stringify([grupKey, p]).split("'").join("&#39;")}' 
                            title="Lompat ke Halaman ${p}"
                            class="inline-block h-1.5 rounded-full transition-all ${isActive ? 'w-3 bg-indigo-500' : 'w-1.5 bg-neutral-600 hover:bg-neutral-400 cursor-pointer'}">
                    </button>
                `;
            }
            navDots.innerHTML = dotsHtml;
        }
    },

    nextColPage(grupKey) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const currentPage = Math.min(totalPages, Math.max(1, this._groupPages[grupKey] || 1));
        
        if (currentPage < totalPages) {
            this._groupPages[grupKey] = currentPage + 1;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    prevColPage(grupKey) {
        const currentPage = Math.max(1, this._groupPages[grupKey] || 1);
        if (currentPage > 1) {
            this._groupPages[grupKey] = currentPage - 1;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    goToColPage(grupKey, pageNum) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const targetPage = Math.min(totalPages, Math.max(1, pageNum));

        if (this._groupPages[grupKey] !== targetPage) {
            this._groupPages[grupKey] = targetPage;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    toggleAutoSort(grupKey) {
        const key = 'map_autosort_' + grupKey;
        const current = localStorage.getItem(key) === 'true';
        localStorage.setItem(key, !current ? 'true' : 'false');
        if (window.Dashboard && window.Dashboard.lastData) {
            window.Dashboard._render(window.Dashboard.lastData, true);
        }
    },

    isNicSpeedDrop(speed) {
        // Cek preferensi user: jika deteksi dimatikan (misal pakai Cat 5 / 100Mbps), jangan tampilkan warning
        const isDetectionEnabled = localStorage.getItem('dashboard_nic_drop_detection') !== 'false';
        if (!isDetectionEnabled) return false;

        if (!speed || speed === '-' || speed === 'Unknown') return false;
        const s = String(speed).toLowerCase();
        let isGigabitOrMore = false;
        if (s.includes('gbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1.0;
        } else if (s.includes('mbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1000.0;
        }
        return !isGigabitOrMore;
    },
    });
})();
