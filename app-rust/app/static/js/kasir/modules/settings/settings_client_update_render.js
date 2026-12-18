// app/static/js/kasir/modules/settings/settings_client_update_render.js
(function () {
    window.__TM_SettingsClientUpdateParts = window.__TM_SettingsClientUpdateParts || {};
    window.__TM_SettingsClientUpdateParts.render = {
    async refresh() {
        try {
            const res = await API.request('/api/v1/kasir/settings/client-update');
            if (res && res.success) {
                this.packageInfo = res;
                this.renderInfo();
            }
        } catch (err) {
            console.error('[ClientUpdate] Gagal memuat info paket:', err);
        }
    },

    renderInfo() {
        const info = this.packageInfo;
        const statusBadge = document.getElementById('client-update-status-badge');
        const sizeEl = document.getElementById('client-update-size');
        const dateEl = document.getElementById('client-update-date');
        const shaEl = document.getElementById('client-update-sha256');
        const btnDelete = document.getElementById('btn-delete-package');
        const btnBroadcast = document.getElementById('btn-broadcast-update');

        if (!info || !info.exists) {
            if (statusBadge) {
                statusBadge.className = 'px-2.5 py-1 rounded text-xs font-mono bg-neutral-900 text-neutral-500 border border-neutral-800';
                statusBadge.innerText = 'Paket Belum Tersedia';
            }
            if (sizeEl) sizeEl.innerText = '-';
            if (dateEl) dateEl.innerText = '-';
            if (shaEl) shaEl.innerText = '-';
            if (btnDelete) btnDelete.disabled = true;
            if (btnBroadcast) btnBroadcast.disabled = true;
            return;
        }

        if (statusBadge) {
            statusBadge.className = 'px-2.5 py-1 rounded text-xs font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-800/80 font-bold';
            statusBadge.innerText = '✓ Siap Distribusi';
        }
        if (sizeEl) sizeEl.innerText = info.file_size_formatted;
        if (dateEl) dateEl.innerText = info.modified_at;
        if (shaEl) shaEl.innerText = info.sha256;
        if (btnDelete) btnDelete.disabled = false;
        if (btnBroadcast) btnBroadcast.disabled = false;
    },

    _setDropzoneBusy(busy) {
        const zone = document.getElementById('client-update-dropzone');
        if (!zone) return;
        zone.classList.toggle('pointer-events-none', busy);
        zone.classList.toggle('opacity-60', busy);
    },

    async _hashFile(file) {
        if (!window.crypto || !window.crypto.subtle) return '';
        const buffer = await file.arrayBuffer();
        const digest = await window.crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    };
})();
