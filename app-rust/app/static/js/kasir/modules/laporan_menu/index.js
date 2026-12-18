const LaporanMenu = {
    currentDate: null,
    currentKasirId: '',
    currentPage: 1,
    itemsPerPage: 10,
    allData: null,
    currentMetodePembayaran: '',
    _hasResizeListener: false,
    _lastFingerprint: null,

    ...window.__TM_LaporanMenu.state,
    ...window.__TM_LaporanMenu.api,
    ...window.__TM_LaporanMenu.helpers,
    ...window.__TM_LaporanMenu.render,

};

window.LaporanMenu = LaporanMenu;
