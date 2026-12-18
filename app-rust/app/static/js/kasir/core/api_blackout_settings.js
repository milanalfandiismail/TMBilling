// app/static/js/kasir/core/api_blackout_settings.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // ⚡ BLACKOUT (MANUAL)
    blackout: {
        deteksi: (threshold) => API.request('/api/v1/kasir/blackout/deteksi', { method: 'POST', body: JSON.stringify({ threshold_menit: threshold }) }),
        list: (date) => API.request(`/api/v1/kasir/blackout/list${date ? '?date=' + encodeURIComponent(date) : ''}`),
        dates: () => API.request('/api/v1/kasir/blackout/dates'),
        resolveMember: (sesiId) => API.request(`/api/v1/kasir/blackout/resolve/member/${sesiId}`, { method: 'POST' }),
        resolveGuestLanjut: (sesiId, pcBaru) => API.request(`/api/v1/kasir/blackout/resolve/guest/lanjut/${sesiId}`, { method: 'POST', body: JSON.stringify({ pc_baru_id: pcBaru }) }),
        resolveGuestTutup: (sesiId) => API.request(`/api/v1/kasir/blackout/resolve/guest/tutup/${sesiId}`, { method: 'POST' }),
        resolveGuestSama: (sesiId) => API.request(`/api/v1/kasir/blackout/resolve/guest/sama/${sesiId}`, { method: 'POST' }),
        clearResolved: (date) => API.request('/api/v1/kasir/blackout/clear', { method: 'POST', body: JSON.stringify({ date }) }),
        forceAllAndDetect: () => API.request('/api/v1/kasir/blackout/force-all-and-detect', { method: 'POST' }),
    },

    settings: {
        getAll: () => API.request('/api/v1/kasir/settings/'),
        updateAutoShutdown: (timerSeconds) => API.request('/api/v1/kasir/settings/auto-shutdown', {
            method: 'PUT',
            body: JSON.stringify({ timer_seconds: timerSeconds })
        }),
        updateClientPollingInterval: (intervalSeconds) => API.request('/api/v1/kasir/settings/client-polling-interval', {
            method: 'PUT',
            body: JSON.stringify({ interval_seconds: intervalSeconds })
        }),
        manualBackup: () => API.request('/api/v1/kasir/settings/backup/manual', {
            method: 'POST'
        }),
    }
});
