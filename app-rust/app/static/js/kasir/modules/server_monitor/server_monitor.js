// app/static/js/kasir/modules/server_monitor/server_monitor.js

/**
 * Server Monitor Module
 * Handles polling and updating of the Server Resource Monitor widget on the Dashboard.
 */

const ServerMonitor = Object.assign({
    interval: null,
    isPolling: false,
    _lastDiskAlertKey: null,
}, window.__TMServerMonitorParts || {});

window.ServerMonitor = ServerMonitor;
