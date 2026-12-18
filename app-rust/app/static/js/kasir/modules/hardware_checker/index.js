// app/static/js/kasir/modules/hardware_checker/index.js

(function () {
    const parts = window.__TM_HardwareCheckerParts || {};
    const HardwareChecker = Object.assign({}, parts.core, parts.load, parts.actions, parts.detail);
    window.HardwareChecker = HardwareChecker;
})();
