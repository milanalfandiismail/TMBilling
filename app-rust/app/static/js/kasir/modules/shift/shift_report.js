(function () {
    const ns = window.__TM_ShiftReport || (window.__TM_ShiftReport = {});
    window.ShiftCore = Object.assign(window.ShiftCore, {
        showHasilShift: ns.showHasilShift,
        printHandover: ns.printHandover,
        printThermalReceipt: ns.printThermalReceipt
    });
})();
