// app/static/js/kasir/modules/uptime/index.js

(function () {
    const parts = window.__TM_UptimeParts || {};
    const UptimeTracker = Object.assign({}, parts.state, parts.load, parts.render, parts.rows);
    window.UptimeTracker = UptimeTracker;
})();
