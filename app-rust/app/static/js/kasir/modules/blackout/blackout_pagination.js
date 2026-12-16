(function () {
    window.__TM_BlackoutParts = window.__TM_BlackoutParts || {};
    Object.assign(window.__TM_BlackoutParts, {
    gotoPage(page) {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        const startIdx = (this.currentPage - 1) * this.perPage;
        const pageItems = this.filteredData.slice(startIdx, startIdx + this.perPage);
        this.renderTable(pageItems);
        this.renderPagination();
    },

    renderPagination() {
        const container = document.getElementById('blackout-pagination-controls');
        if (!container) return;

        const totalRecords = this.filteredData.length;
        if (totalRecords === 0) {
            container.innerHTML = '';
            return;
        }

        const startItem = (this.currentPage - 1) * this.perPage + 1;
        const endItem = Math.min(this.currentPage * this.perPage, totalRecords);
        const hasPrev = this.currentPage > 1;
        const hasNext = this.currentPage < this.totalPages;

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        container.innerHTML = `
            <div class="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-mono">
                <div class="text-neutral-400 truncate">
                    <span class="sm:hidden font-mono text-[10px]">${startItem}-${endItem}/${totalRecords}</span>
                    <span class="hidden sm:inline">Menampilkan <strong class="text-neutral-200">${startItem}-${endItem}</strong> dari <strong class="text-neutral-200">${totalRecords}</strong> Sesi</span>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button  data-on-click="Blackout.gotoPage" data-on-click-args='${JSON.stringify([this.currentPage - 1]).split("'").join("&#39;")}'
                        class="px-2 sm:px-2.5 py-0.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 font-bold rounded transition-colors ${!hasPrev ? 'opacity-30 cursor-not-allowed' : ''}" ${!hasPrev ? 'disabled' : ''}
                        title="Halaman Sebelumnya">
                        <span class="sm:hidden font-bold">&lsaquo;</span>
                        <span class="hidden sm:inline">&larr; Prev</span>
                    </button>
                    <span class="px-1.5 sm:px-2 py-0.5 bg-[#0c0c0c] border border-[#1c1c1c] rounded text-neutral-200 font-mono font-bold text-[10px] sm:text-xs">
                        ${this.currentPage}/${this.totalPages}
                    </span>
                    <button  data-on-click="Blackout.gotoPage" data-on-click-args='${JSON.stringify([this.currentPage + 1]).split("'").join("&#39;")}'
                        class="px-2 sm:px-2.5 py-0.5 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 font-bold rounded transition-colors ${!hasNext ? 'opacity-30 cursor-not-allowed' : ''}" ${!hasNext ? 'disabled' : ''}
                        title="Halaman Berikutnya">
                        <span class="sm:hidden font-bold">&rsaquo;</span>
                        <span class="hidden sm:inline">Next &rarr;</span>
                    </button>
                </div>
            </div>
        `;
    },

    });
})();
