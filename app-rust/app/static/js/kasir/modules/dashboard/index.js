// app/static/js/kasir/modules/dashboard/index.js

/**
 * Main Controller untuk Dashboard Kasir TMBilling.
 * Mengkoordinasikan perenderan grid PC, context menu, filter grup, dan modal refilling/refund.
 */

const Dashboard = Object.assign({
    refreshInterval: null,
    isSidebarMini: false,
    activeGrup: 'semua',
    _dragSource: null,
    lastData: null,
    _currentPcId: null,
    _searchMembers: [],
    _searchFiltered: [],
    _searchPage: 1,
    _searchPerPage: 8,
    _searchDebounceTimer: null,
    _loading: false,

    grupStyles: {
        'vvip': { text: 'text-rose-400', border: 'border-rose-800', bg: 'bg-rose-500/10', dot: 'bg-rose-500' },
        'vip': { text: 'text-amber-400', border: 'border-amber-800', bg: 'bg-amber-500/10', dot: 'bg-amber-500' },
        'reguler': { text: 'text-indigo-400', border: 'border-indigo-800', bg: 'bg-indigo-500/10', dot: 'bg-indigo-500' }
    },
}, window.__TM_DashboardParts || {});

Object.assign(Dashboard, CompactGrid);
window.Dashboard = Dashboard;
