// app/static/js/kasir/modules/member/member_refill.js

(function () {
    const MemberRefill = {
        _currentPaketList: [],
        _paketList: [],
        _paketCardHtml: null,
        _selections: {},
        _paketPage: 1,
        _paketPerPage: 8,
    };

    Object.assign(MemberRefill, window.__TM_MemberRefillList);
    Object.assign(MemberRefill, window.__TM_MemberRefillSelection);
    Object.assign(MemberRefill, window.__TM_MemberRefillOpen);
    window.MemberRefill = MemberRefill;
})();
