// app/static/js/kasir/modules/user/index.js

const User = Object.assign({
    editingId: null,
    _lastFingerprint: null,
    _allUsers: [],
    _hasResizeListener: false,
    _searchTimer: null,
    searchQuery: '',
    currentPage: 1,
    perPage: 7,
    arsipMode: false,
}, window.__TM_UserParts || {});

window.User = User;
