/* app/static/js/member/dashboard.js */
// Facade; submodul dashboard_utils.js, dashboard_tabs.js, dashboard_history.js, dashboard_livepc.js, dashboard_profile.js dimuat sebelum file ini.

const MemberHistoryState = {
    tx: { page: 1, jenis: 'all', q: '' },
    sesi: { page: 1, q: '' }
};
const _searchTimers = {};
let _livePcData = [];
let _livePcFilter = 'all';

// DOMContentLoaded with bound guard
if (!window._boundMemberDashboard) {
    window._boundMemberDashboard = true;
    window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('tx_page') || urlParams.has('sesi_page')) {
        MemberHistoryState.tx.page = Number(urlParams.get('tx_page')) || 1;
        MemberHistoryState.sesi.page = Number(urlParams.get('sesi_page')) || 1;
        switchTab('dashboard');
    } else {
        const activeTab = sessionStorage.getItem('activeMemberTab') || 'dashboard';
        switchTab(activeTab);
    }
    });
}
