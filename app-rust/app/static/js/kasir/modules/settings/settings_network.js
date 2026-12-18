// app/static/js/kasir/modules/settings/settings_network.js
/**
 * Facade SettingsNetwork untuk pengaturan jaringan & remote akses:
 * Whitelist IP kasir, QR code link access, dan Cloudflare Tunnel Auto-Manager.
 */
(function () {
    const SettingsNetwork = Object.assign(
        {},
        window.__TM_SettingsNetworkTemplate || {},
        window.__TM_SettingsNetworkWhitelist || {},
        window.__TM_SettingsNetworkCloudflare || {}
    );

    window.SettingsNetwork = SettingsNetwork;
})();
