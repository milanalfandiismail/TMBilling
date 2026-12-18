(function () {
    const ns = window.__TM_ShiftReport || (window.__TM_ShiftReport = {});
    ns.showHasilShift = function (result) {
        const data = ns.normalizeReport(result);
        Shift._lastHandoverResult = result;
        Modal.show(ns.buildModalHtml(data, result));
    };
})();
