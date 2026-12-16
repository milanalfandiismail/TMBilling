// app/static/js/kasir/modules/dashboard/dashboard_compact_card_helpers.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    parts._cardRow2Html = function (pc, state) {
        const { isKeyMismatch, isLostConnection, isSpeedDrop, isActive, sesi, isAfk, activeAppName } = state;
        let row2Html = '';
        if (isKeyMismatch) {
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-fuchsia-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ API Key Client tidak cocok dengan Server! Cek config.ini pada PC ini.">🔑 KEY TIDAK COCOK</span></div>`;
        } else if (isLostConnection) {
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ TERPUTUS">⚠️ TERPUTUS</span></div>`;
        } else if (isSpeedDrop) {
            const displaySpeed = pc.nic_speed || '100 Mbps';
            const tooltipTitle = `⚠️ Kecepatan LAN Drop: ${displaySpeed} (Normal: 1 Gbps) | Proses: ${pc.active_window || '-'}`;
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="${Utils.escapeHtml(tooltipTitle)}">⚠️ LAN ${Utils.escapeHtml(displaySpeed)}</span></div>`;
        } else if (isActive && sesi && isAfk) {
            const afkText = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
            row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-amber-400 font-bold truncate mt-0.5" title="${Utils.escapeHtml(afkText)}">${Utils.escapeHtml(afkText)}</div>`;
        } else {
            row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-400 truncate mt-0.5" title="${Utils.escapeHtml(activeAppName || '-')}">${Utils.escapeHtml(activeAppName || '-')}</div>`;
        }
        return row2Html;
    };
})();
