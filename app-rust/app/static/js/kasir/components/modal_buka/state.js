// app/static/js/kasir/components/modal_buka/state.js

(function () {
    window.__TM_BukaModalParts = window.__TM_BukaModalParts || {};
    window.__TM_BukaModalParts.state = {
    pcKode: null,
    pcGrup: null,
    isBatch: false,
    pcList: [],
    _currentPaketList: [],
    _selectedPaketId: null,
    _page: 1,
    _pageSize() {
        const w = window.innerWidth;
        if (w >= 1536) return 6;
        if (w >= 1024) return 5;
        if (w >= 640) return 4;
        return 3;
    },

    async open(pcKode, pcGrup) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this.isBatch = false;
        this.pcList = [];
        this.pcKode = pcKode;
        this.pcGrup = pcGrup;
        this._selectedPaketId = null;
        await this._renderModal();
    },

    async openBatch(pcList) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!pcList || pcList.length === 0) return;
        this.isBatch = true;
        this.pcList = pcList;
        this.pcKode = pcList.map(p => p.kode).join(', ');
        // If all PCs have same group, use it; otherwise 'semua'
        const groups = [...new Set(pcList.map(p => p.grup || 'reguler'))];
        this.pcGrup = groups.length === 1 ? groups[0] : '';
        this._selectedPaketId = null;
        await this._renderModal();
    },
    };
})();
