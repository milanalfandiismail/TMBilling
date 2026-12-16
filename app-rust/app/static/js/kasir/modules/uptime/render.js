(function () {
    window.__TM_UptimeParts = window.__TM_UptimeParts || {};
    const render = {
    renderGroupPills(items) {
        const pillsContainer = document.getElementById('uptime-group-pills');
        if (!pillsContainer) return;

        if (items.length === 0) {
            pillsContainer.innerHTML = '';
            return;
        }

        // Count per group
        const counts = { 'Semua': items.length };
        items.forEach(item => {
            const g = item.grup || 'Reguler';
            counts[g] = (counts[g] || 0) + 1;
        });

        const groups = Object.keys(counts);
        pillsContainer.innerHTML = groups.map(g => {
            const count = counts[g];
            const isActive = this.activeGroup === g;
            const activeCls = isActive 
                ? "bg-neutral-100 text-black font-bold shadow-sm" 
                : "bg-[#161616] hover:bg-[#222] text-neutral-300 hover:text-white border border-[#262626]";
            const safeG = Utils.escapeHtml(g);
            const label = g === 'Semua' ? 'SEMUA' : safeG.toUpperCase();
            return `
                <button type="button" data-group="${safeG}"  data-on-click="UptimeTracker.filterByGroup" data-on-click-el
                    class="uptime-group-btn px-2 sm:px-2.5 py-0.5 sm:py-1 rounded text-[10px] sm:text-xs transition-all whitespace-nowrap flex items-center gap-1.5 ${activeCls}">
                    <span class="uppercase">${label}</span>
                    <span class="px-1.5 py-0.2 rounded-full text-[9px] ${isActive ? 'bg-black/20 text-black font-bold' : 'bg-[#262626] text-neutral-400'} font-mono">${count}</span>
                </button>
            `;
        }).join('');
    },

    filterByGroup(grup) {
        if (grup && grup.dataset) grup = grup.dataset.group;
        this.activeGroup = grup;
        this.currentPage = 1;
        this.renderGroupPills(this._rawData);
        this.renderTableContent();
    },

    goToPage(page) {
        this.currentPage = page;
        this.renderTableContent();
    },

    renderTableContent() {
        const tbody = document.getElementById('uptime-table-body');
        const pagContainer = document.getElementById('uptime-pagination');
        const pagInfo = document.getElementById('uptime-pagination-info');
        const pagControls = document.getElementById('uptime-pagination-controls');
        if (!tbody) return;

        // Filter by activeGroup
        let filtered = this._rawData;
        if (this.activeGroup !== 'Semua') {
            filtered = filtered.filter(item => (item.grup || 'Reguler') === this.activeGroup);
        }

        const totalFiltered = filtered.length;

        if (totalFiltered === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-8 text-neutral-500 text-xs">
                        Tidak ada aktivitas PC client yang terekam.
                    </td>
                </tr>
            `;
            if (pagContainer) pagContainer.classList.add('hidden');
            return;
        }

        // Pagination calculations
        const totalPages = Math.ceil(totalFiltered / this.perPage) || 1;
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        if (this.currentPage < 1) this.currentPage = 1;

        const startIdx = (this.currentPage - 1) * this.perPage;
        const endIdx = Math.min(startIdx + this.perPage, totalFiltered);
        const pagedItems = filtered.slice(startIdx, endIdx);

        // Render rows
        if (this._reportMeta.mode === 'daily') {
            tbody.innerHTML = pagedItems.map(item => this._renderDailyRow(item)).join('');
        } else {
            tbody.innerHTML = pagedItems.map(item => this._renderRangeRow(item)).join('');
        }

        // Render Pagination Controls
        if (pagContainer && pagInfo && pagControls) {
            pagInfo.textContent = `Menampilkan ${startIdx + 1}-${endIdx} dari ${totalFiltered} PC`;
            if (totalFiltered <= this.perPage) {
                pagControls.innerHTML = '';
                pagContainer.classList.remove('hidden');
            } else {
                pagContainer.classList.remove('hidden');

                let buttonsHtml = '';

                // Prev button
                const prevDisabled = this.currentPage <= 1;
                buttonsHtml += `
                    <button type="button"  data-on-click="UptimeTracker.goToPage" data-on-click-args='${JSON.stringify([this.currentPage - 1]).split("'").join("&#39;")}' ${prevDisabled ? 'disabled' : ''}
                        class="px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold transition-all bg-[#161616] border border-[#262626] text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#222]">
                        &larr;
                    </button>
                `;

                // Page pills
                for (let p = 1; p <= totalPages; p++) {
                    const isCur = p === this.currentPage;
                    buttonsHtml += `
                        <button type="button"  data-on-click="UptimeTracker.goToPage" data-on-click-args='${JSON.stringify([p]).split("'").join("&#39;")}'
                            class="px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold transition-all ${isCur ? 'bg-neutral-100 text-black shadow-sm' : 'bg-[#161616] hover:bg-[#222] text-neutral-300 border border-[#262626]'}">
                            ${p}
                        </button>
                    `;
                }

                // Next button
                const nextDisabled = this.currentPage >= totalPages;
                buttonsHtml += `
                    <button type="button"  data-on-click="UptimeTracker.goToPage" data-on-click-args='${JSON.stringify([this.currentPage + 1]).split("'").join("&#39;")}' ${nextDisabled ? 'disabled' : ''}
                        class="px-2.5 py-1 rounded text-[10px] sm:text-xs font-bold transition-all bg-[#161616] border border-[#262626] text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#222]">
                        &rarr;
                    </button>
                `;

                pagControls.innerHTML = buttonsHtml;
            }
        }
    },
    };
    window.__TM_UptimeParts.render = render;
})();
