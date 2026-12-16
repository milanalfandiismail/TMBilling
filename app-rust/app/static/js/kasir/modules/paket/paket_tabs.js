// app/static/js/kasir/modules/paket/paket_tabs.js
// Submodul tab/grup/rendering Paket; dimuat sebelum index.js
(function () {
    window.__TM_PaketParts = window.__TM_PaketParts || {};
    Object.assign(window.__TM_PaketParts, {
    renderTabs() {
        const tabsContainer = document.getElementById('paket-group-tabs');
        if (!tabsContainer) return;

        if (!this.groups || this.groups.length === 0) {
            tabsContainer.innerHTML = '<span class="text-[11px] 2xl:text-xs text-neutral-500 py-1">Belum ada grup PC</span>';
            return;
        }

        const total = this.arsipMode
            ? Object.values(this._arsipCounts || {}).reduce((a, b) => a + b, 0)
            : (this._allPaketList || []).length;
        const allTab = `
            <button type="button"  data-on-click="Paket.selectGroup" data-on-click-args='${JSON.stringify([""]).split("'").join("&#39;")}'
                class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 ${!this.currentGrupId ? 'bg-[#161616] text-white border border-neutral-400 shadow-sm' : 'bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c]'}">
                <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full bg-neutral-500"></span>
                <span class="tracking-wide uppercase">SEMUA</span>
                <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono ${!this.currentGrupId ? 'bg-[#242424] text-neutral-200 font-bold' : 'bg-[#141414] text-neutral-500 font-semibold'}">${total}</span>
            </button>`;
        const source = (this.arsipMode ? (this._arsipGroups || this.groups) : this.groups || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
        const tabsHtml = allTab + source.map(g => {
            const count = this.arsipMode
                ? ((this._arsipCounts || {})[String(g.id)] || 0)
                : (this._allPaketList || []).filter(p => Number(p.grup_id) === Number(g.id)).length;
            if (this.arsipMode && count === 0) return '';
            const isActive = Number(this.currentGrupId) === Number(g.id);
            const gColor = g.warna || '#3B82F6';

            if (isActive) {
                return `
                    <button type="button"  data-on-click="Paket.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#161616] text-white border shadow-sm"
                        style="border-color: ${Utils.escapeHtml(gColor)};">
                        <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full" style="background-color: ${Utils.escapeHtml(gColor)};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#242424] text-neutral-200 font-bold">${count}</span>
                    </button>
                `;
            } else {
                return `
                    <button type="button"  data-on-click="Paket.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c]">
                        <span class="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full opacity-60" style="background-color: ${Utils.escapeHtml(gColor)};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#141414] text-neutral-500 font-semibold">${count}</span>
                    </button>
                `;
            }
        }).join('');

        tabsContainer.innerHTML = tabsHtml;
    },

    selectGroup(grupId) {
        this.currentGrupId = (grupId === '' || grupId === null || grupId === undefined) ? '' : Number(grupId);
        this.currentPage = 1;
        this.renderTabs();
        if (this.arsipMode) {
            ArsipList.setGrup(this.currentGrupId || null);
            ArsipList.mount({ res: 'paket', container: document.getElementById('paket-arsip-list') });
            return;
        }
        this.renderActiveGroup();
    },

    renderActiveGroup() {
        const activeGroup = (this.groups || []).find(g => Number(g.id) === Number(this.currentGrupId)) || null;
        const filteredList = this.currentGrupId
            ? (this._allPaketList || []).filter(p => Number(p.grup_id) === Number(this.currentGrupId))
            : (this._allPaketList || []);

        PaketTable.render(filteredList, {
            activeGroup: activeGroup,
            currentPage: this.currentPage,
            perPage: this.perPage
        });
    },
    });
})();
