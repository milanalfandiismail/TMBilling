// app/static/js/kasir/modules/member/groups.js

(function () {
    window.__TM_MemberGroups = {
    renderGroupTabs(groups) {
        const tabsContainer = document.getElementById('member-group-tabs');
        if (!tabsContainer) return;

        if (!groups || groups.length === 0) {
            tabsContainer.innerHTML = '<span class="text-[11px] text-neutral-500 py-1">Belum ada grup member</span>';
            return;
        }

        const isAllActive = !this.currentGrupId;
        let tabsHtml = `
            <button type="button"  data-on-click="Member.selectGroup" data-on-click-args='${JSON.stringify([""]).split("'").join("&#39;")}'
                class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${isAllActive ? 'bg-[#161616] text-white border border-neutral-400 shadow-sm' : 'bg-[#0a0a0a] text-neutral-400 border border-[#1f1f1f] hover:border-[#333] hover:text-neutral-200'}">
                <span class="w-1.5 h-1.5 rounded-full ${isAllActive ? 'bg-neutral-200' : 'bg-neutral-600'}"></span>
                <span class="tracking-wide uppercase">SEMUA</span>
            </button>
        `;

        tabsHtml += groups.map(g => {
            const counts = this.arsipMode ? (this._arsipCounts || {}) : (this._grupCounts || {});
            const count = counts[String(g.id)] || 0;
            if (this.arsipMode && count === 0) return '';
            const countLabel = count > 0 ? ` (${count})` : '';
            const isActive = String(this.currentGrupId) === String(g.id);
            const gColor = Utils.escapeHtml(g.warna || '#3B82F6');

            if (isActive) {
                return `
                    <button type="button"  data-on-click="Member.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 bg-[#161616] text-white border shadow-sm"
                        style="border-color: ${gColor};">
                        <span class="w-2 h-2 rounded-full" style="background-color: ${gColor};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}${countLabel}</span>
                    </button>
                `;
            } else {
                return `
                    <button type="button"  data-on-click="Member.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-xs font-medium transition-all flex items-center gap-1.5 shrink-0 bg-[#0a0a0a] text-neutral-400 border border-[#1f1f1f] hover:border-[#333] hover:text-neutral-200">
                        <span class="w-1.5 h-1.5 rounded-full" style="background-color: ${gColor};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}${countLabel}</span>
                    </button>
                `;
            }
        }).join('');

        tabsContainer.innerHTML = tabsHtml;
    },

    selectGroup(grupId) {
        this.currentGrupId = (grupId !== undefined && grupId !== null && grupId !== '') ? String(grupId) : '';
        this.currentPage = 1;
        this.renderGroupTabs(this.arsipMode ? (this._arsipGroups || []) : (this._allGroups || []));
        if (this.arsipMode) {
            ArsipList.setGrup(this.currentGrupId);
            ArsipList.mount({ res: 'member', container: document.getElementById('member-arsip-list') });
            return;
        }
        this.load();
    },

    doSearch() {
        const searchInput = document.getElementById('member-search-input');
        this.searchQuery = searchInput ? searchInput.value.trim() : '';
        const clearBtn = document.getElementById('member-search-clear');
        if (clearBtn) clearBtn.classList.toggle('hidden', !this.searchQuery);
        this.currentPage = 1;
        this.load();
    },

    debouncedSearch: Utils.debounce(function() {
        Member.doSearch();
    }, 400),

    clearSearch() {
        const searchInput = document.getElementById('member-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('member-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        this.load();
    },

    changePerPage(n) {
        this.perPage = parseInt(n) || this.getAdaptivePerPage();
        this.currentPage = 1;
        this.load();
    },

    gotoPage(p) {
        if (p < 1 || p > this.totalPages) return;
        this.currentPage = p;
        this.load();
    },
    };
})();
