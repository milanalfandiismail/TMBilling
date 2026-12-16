// app/static/js/kasir/modules/settings/index.js
/**
 * Modul Settings terpadu untuk halaman Pengaturan Kasir TMBilling.
 * Menggabungkan sub-modul terfokus:
 * - SettingsGeneral: Profil warnet, CKEditor announcement, pembayaran, backup, dan timezone.
 * - SettingsScheduler: Penjadwalan backup otomatis, log cleanup, dan screenshot berkala.
 * - SettingsNetwork: Whitelist IP kasir & Cloudflare Tunnel auto-manager.
 */

const Settings = {
    currentSubTab: 'general',

    // Spread sub-modul domain ke dalam facade objek
    ...(window.SettingsGeneral || {}),
    ...(window.SettingsScheduler || {}),
    ...(window.SettingsNetwork || {}),
    ...(window.SettingsClientUpdate || {}),

    // Spread bagian Settings yang dipecah per tanggung jawab
    ...(window.__TMSettingsIndexLoad || {}),
    ...(window.__TMSettingsIndexSubtabs || {}),
    ...(window.__TMSettingsIndexNavigation || {}),

};

window.Settings = Settings;
