// app/static/js/kasir/modules/settings/settings_backup_db.js
(function () {
    const parts = window.__TM_SettingsBackupDbParts || {};
    window.SettingsGeneral = window.SettingsGeneral || {};
    Object.assign(window.SettingsGeneral, parts.providers, parts.files, parts.stats, parts.maintenance, parts.purge);
})();
