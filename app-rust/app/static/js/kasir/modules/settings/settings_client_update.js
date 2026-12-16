// app/static/js/kasir/modules/settings/settings_client_update.js
/**
 * Sub-modul SettingsClientUpdate (facade):
 * Mengelola upload paket biner TMBilling.exe untuk PC klien (WarnetAgent),
 * memvalidasi status biner di server, serta menyiarkan perintah pembaruan massal.
 */
(function () {
    const parts = window.__TM_SettingsClientUpdateParts || {};
    const SettingsClientUpdate = Object.assign(
        { packageInfo: null, isUploading: false },
        parts.events,
        parts.render,
        parts.upload
    );
    window.SettingsClientUpdate = SettingsClientUpdate;
})();
