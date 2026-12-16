// app/static/js/kasir/modules/grup/index.js

const Grup = Object.assign({
    _lastFingerprint: null,
    _allGrupList: [],
    _hasResizeListener: false,
    _searchTimer: null,
    searchQuery: '',
    currentPage: 1,
    perPage: 7,
    arsipMode: false,
}, window.__TM_GrupParts || {});

window.Grup = Grup;
