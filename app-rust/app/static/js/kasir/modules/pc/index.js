// app/static/js/kasir/modules/pc/index.js

const PC = Object.assign({
    currentPage: 1,
    perPage: 6,
    searchQuery: '',
    currentGrupId: '',
    groups: [],
    _allPcs: [],
    _lastFingerprint: null,
    _hasResizeListener: false,
    arsipMode: false,
}, window.__TM_PCParts || {});

Object.assign(PC, PCGrid);
Object.assign(PC, PCModal);
window.PC = PC;
