// app/static/js/kasir/modules/paket/index.js
// Facade; submodul paket_view.js, paket_load.js, paket_tabs.js, paket_crud.js dimuat sebelum file ini.

const Paket = Object.assign({
    currentPage: 1,
    perPage: 5,
    searchQuery: '',
    currentGrupId: '',
    groups: [],
    _allPaketList: [],
    _lastFingerprint: null,
    _hasResizeListener: false,
    arsipMode: false,
}, window.__TM_PaketParts || {});

Object.assign(Paket, PaketTable);
Object.assign(Paket, PaketModal);
window.Paket = Paket;
