// app/static/js/kasir/modules/screenshot/index.js

const Screenshot = Object.assign({
    cachedData: [],
    groups: [],
    currentGrupId: null,
    searchQuery: '',
    filterStatus: 'all',
    searchTimeout: null,
    _isFetching: false,
    _lastFingerprint: null,
    _groupsCache: null,
}, window.__TM_ScreenshotParts || {});

window.Screenshot = Screenshot;
