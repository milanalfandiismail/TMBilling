// app/static/js/kasir/components/modal_tambah/state.js

(function () {
    window.__TM_TambahModalParts = window.__TM_TambahModalParts || {};
    window.__TM_TambahModalParts.state = {
    sesiId: null,
    isBatch: false,
    pcList: [],
    _currentPaketList: [],
    _sesiInfo: null,
    _page: 1,
    _pageSize() {
        const w = window.innerWidth;
        if (w >= 1536) return 6;
        if (w >= 1024) return 5;
        if (w >= 640) return 4;
        return 3;
    },
    async open(sesiId, pcGrup) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this.isBatch = false;
        this.pcList = [];
        this.sesiId = sesiId;
        await this._renderModal(sesiId, pcGrup);
    },

    async openBatch(pcList) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!pcList || pcList.length === 0) return;
        this.isBatch = true;
        this.pcList = pcList;
        this.sesiId = pcList[0]?.sesi_detail?.id;
        const pcGrup = pcList[0]?.grup || 'reguler';
        await this._renderModal(this.sesiId, pcGrup);
    },
    syncLive(pcList) {
        const elSisa = document.getElementById('tambah-modal-sisa-waktu');
        if (!elSisa || this.isBatch || !this.sesiId) return;

        const list = Array.isArray(pcList) ? pcList : (typeof Dashboard !== 'undefined' && Dashboard.lastData?.pc_list ? Dashboard.lastData.pc_list : []);
        if (!list || !list.length) return;

        const targetPc = list.find(p => 
            (p.sesi_detail && (p.sesi_detail.id == this.sesiId || p.sesi_detail.sesi_id == this.sesiId)) || 
            p.sesi_id == this.sesiId || 
            (this._sesiInfo && this._sesiInfo.pc_kode && this._sesiInfo.pc_kode !== '-' && p.kode === this._sesiInfo.pc_kode)
        );
        if (targetPc && targetPc.sesi_detail) {
            const sd = targetPc.sesi_detail;
            const sisa = sd.sisa_menit !== undefined ? sd.sisa_menit : (sd.sisa_waktu !== undefined ? sd.sisa_waktu : (targetPc.sisa_waktu || 0));
            if (this._sesiInfo) {
                this._sesiInfo.sisa_waktu = sisa;
                this._sesiInfo.sisa_menit = sisa;
            }
            elSisa.textContent = Utils.formatDurasiFriendly(sisa);
        }
    }
    };
})();
