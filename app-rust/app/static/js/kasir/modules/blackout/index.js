// app/static/js/kasir/modules/blackout/index.js

const Blackout = Object.assign({
    currentDate: null,
    allData: [],
    filteredData: [],
    currentPage: 1,
    perPage: 6,
    totalPages: 1,
    currentStatusFilter: 'all',  // 'all' | 'pending' | 'resolved'
    currentTypeFilter: 'all',    // 'all' | 'member' | 'guest'
    currentGroupFilter: 'all',   // 'all' | specific group name (lowercase)
    searchQuery: '',
    _allGroups: [],
    _lastFingerprint: null,
    _hasResizeListener: false,

    debouncedSearch: Utils.debounce(function() {
        Blackout.doSearch();
    }, 300),
}, window.__TM_BlackoutParts || {});

window.Blackout = Blackout;
