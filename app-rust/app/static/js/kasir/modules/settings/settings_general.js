// app/static/js/kasir/modules/settings/settings_general.js
(function () {
    const parts = window.__TM_SettingsGeneralParts || {};
    const SettingsGeneral = Object.assign({}, parts.core, parts.ckeditor, parts.actions, parts.payment_logic, parts.payment_modal);
    window.SettingsGeneral = SettingsGeneral;
})();
