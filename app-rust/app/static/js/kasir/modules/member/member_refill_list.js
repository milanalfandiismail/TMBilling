// app/static/js/kasir/modules/member/member_refill.js

(function () {
    window.__TM_MemberRefillList = {
    _pageSize() {
        const w = window.innerWidth;
        if (w >= 1536) return 6;
        if (w >= 1024) return 5;
        if (w >= 640) return 4;
        return 3;
    },

    reset() {
        this._currentPaketList = [];
        this._paketList = [];
        this._paketCardHtml = null;
        this._selections = {};
        this._paketPage = 1;
    },

    _renderPaketList() {
        const container = document.getElementById('mem-paket-cards');
        if (!container) return;
        const paketList = this._paketList || [];
        const totalPages = Math.max(1, Math.ceil(paketList.length / this._paketPerPage));
        if (this._paketPage > totalPages) this._paketPage = totalPages;
        if (this._paketPage < 1) this._paketPage = 1;
        const start = (this._paketPage - 1) * this._paketPerPage;
        const pageData = paketList.slice(start, start + this._paketPerPage);
        container.innerHTML = pageData.map(p => this._paketCardHtml(p)).join('');
        this._renderPaketPagination(totalPages);
        pageData.forEach(p => this._applyPaketVisual(p.id));
        this.updateTotalPreview();
    },

    paketPage(delta) {
        const paketList = this._paketList || [];
        const totalPages = Math.max(1, Math.ceil(paketList.length / this._paketPerPage));
        this._paketPage = Math.min(totalPages, Math.max(1, this._paketPage + delta));
        this._renderPaketList();
    },

    _renderPaketPagination(totalPages) {
        const container = document.getElementById('mem-paket-pagination');
        if (!container) return;
        container.innerHTML = `
            <button type="button" data-on-click="MemberRefill.paketPage" data-on-click-args='[-1]' id="mem-paket-prev" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40" ${this._paketPage <= 1 ? 'disabled' : ''}>Sebelumnya</button>
            <span id="mem-paket-page-label" class="text-[10px] font-mono font-bold text-neutral-400">Halaman ${this._paketPage} / ${totalPages}</span>
            <button type="button" data-on-click="MemberRefill.paketPage" data-on-click-args='[1]' id="mem-paket-next" class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 text-[10px] font-bold rounded transition-colors disabled:opacity-40" ${this._paketPage >= totalPages ? 'disabled' : ''}>Berikutnya</button>`;
    },
    };
})();
