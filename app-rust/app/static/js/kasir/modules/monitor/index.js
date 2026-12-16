// app/static/js/kasir/modules/monitor/index.js

const Monitor = Object.assign({
    _lastFingerprint: null,
    filterGroup: 'all',
}, window.__TM_MonitorParts || {});

window.Monitor = Monitor;
