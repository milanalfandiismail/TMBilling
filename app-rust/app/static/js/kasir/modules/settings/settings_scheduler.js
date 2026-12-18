// app/static/js/kasir/modules/settings/settings_scheduler.js
/**
 * Sub-modul SettingsScheduler untuk pengaturan Auto-Scheduler PC & Server:
 * jadwal backup otomatis, pembersihan log (cleanup), dan screenshot berkala.
 * Responsif, zero-page-reload, dengan quick preset pills & live dynamic preview.
 */
(function () {
    const parts = window.__TM_SettingsSchedulerParts || {};
    const SettingsScheduler = Object.assign({}, parts.presets, parts.preview, parts.actions);

    // Bind input & change events for real-time reactivity
    document.addEventListener('DOMContentLoaded', () => {
        ['scheduler-backup-value', 'scheduler-backup-unit', 'scheduler-cleanup-value', 'scheduler-cleanup-unit', 'scheduler-screenshot-enabled', 'scheduler-screenshot-value', 'scheduler-screenshot-unit'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => {
                    if (window.SettingsScheduler) window.SettingsScheduler._updateSchedulerPreview();
                });
                el.addEventListener('change', () => {
                    if (window.SettingsScheduler) window.SettingsScheduler._updateSchedulerPreview();
                });
            }
        });
    });

    window.SettingsScheduler = SettingsScheduler;
})();
