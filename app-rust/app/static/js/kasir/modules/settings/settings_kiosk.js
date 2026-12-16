// app/static/js/kasir/modules/settings/settings_kiosk.js
(function () {
    const parts = window.__TM_SettingsKioskParts || {};
    const SettingsKiosk = Object.assign({}, parts.qris, parts.timezone, parts.gmaps, parts.warnet, parts.actions);
    window.SettingsGeneral = Object.assign(window.SettingsGeneral || {}, SettingsKiosk);
})();
