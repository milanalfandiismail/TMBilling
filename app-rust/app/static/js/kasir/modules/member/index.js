// app/static/js/kasir/modules/member/index.js

(function () {
    const Member = {
        allMembers: [],
        currentPage: 1,
        perPage: 5,
        searchQuery: '',
        currentGrupId: '',
        totalPages: 1,
        totalRecords: 0,
        _currentPaketList: [],

        _lastFingerprint: null,
        _hasResizeListener: false,
        _allGroups: [],
        arsipMode: false,
    };

    Object.assign(Member, window.__TM_MemberLoad);
    Object.assign(Member, window.__TM_MemberGroups);
    Object.assign(Member, window.__TM_MemberMobileActions);
    Object.assign(Member, window.__TM_MemberCrud);
    Object.assign(Member, window.__TM_MemberAddWaktu);
    Object.assign(Member, window.__TM_MemberRefund);
    Object.assign(Member, MemberTable);
    Object.assign(Member, MemberModal);
    window.Member = Member;
})();
