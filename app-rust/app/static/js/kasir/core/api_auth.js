// app/static/js/kasir/core/api_auth.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // 🔗 AUTH KASIR
    auth: {
        login: (u, p) => API.request('/api/v1/kasir/auth/login', { method: 'POST', body: JSON.stringify({ username: u, password: p }) }),
        logout: () => API.request('/api/v1/kasir/auth/logout', { method: 'POST' }),
        check: () => API.request('/api/v1/kasir/auth/check')
    },

    // 🔗 DASHBOARD
    dashboard: {
        // Mengambil data PC yang sudah dikelompokkan berdasarkan grup
        pcList: () => API.request('/api/v1/kasir/dashboard/pc')
    },

    // 🟢 KELOLA GRUP (Baru ditambahkan agar FE dinamis)
    grup: {
        list: (opsi) => API.request('/api/v1/kasir/grup/' + (opsi && opsi.include_arsip ? '?include_arsip=1' : '')),
        create: (data) => API.request('/api/v1/kasir/grup/', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => API.request(`/api/v1/kasir/grup/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        archive: (id) => API.request(`/api/v1/kasir/grup/${id}/archive`, { method: 'POST' }),
        delete: (id) => API.request(`/api/v1/kasir/grup/${id}`, { method: 'DELETE' })
    },

    // 🔗 KELOLA USER (Admin/Kasir)
    user: {
        list: () => API.request('/api/v1/kasir/user/'),
        get: (id) => API.request(`/api/v1/kasir/user/${id}`),
        create: (data) => API.request('/api/v1/kasir/user/', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => API.request(`/api/v1/kasir/user/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id, confirm) => API.request(`/api/v1/kasir/user/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
        archive: (id) => API.request(`/api/v1/kasir/user/${id}/archive`, { method: 'POST' }),
        resetKuota: (id) => API.request(`/api/v1/kasir/user/${id}/reset-kuota`, { method: 'POST' })
    },

    // 🔗 MANAJEMEN SHIFT KASIR (Combined endpoints)
    shift: {
        active: () => API.request('/api/v1/kasir/shift/active'),
        start: (data) => API.request('/api/v1/kasir/shift/start', { method: 'POST', body: JSON.stringify(data) }),
        end: (data) => API.request('/api/v1/kasir/shift/end', { method: 'POST', body: JSON.stringify(data) }),
        forceClose: (data) => API.request('/api/v1/kasir/shift/force-close', { method: 'POST', body: JSON.stringify(data) }),
        summary: (shiftId = null) => API.request(shiftId ? `/api/v1/kasir/shift/${shiftId}/summary` : '/api/v1/kasir/shift/summary'),
        getSummary: (shiftId) => API.request(shiftId ? `/api/v1/kasir/shift/${shiftId}/summary` : '/api/v1/kasir/shift/summary'),
        receipt: (id) => API.request(`/api/v1/kasir/shift/receipt/${id}`),
        history: (params = {}) => {
            const q = new URLSearchParams(params).toString();
            return API.request(`/api/v1/kasir/shift/history${q ? '?' + q : ''}`);
        },
        kasirList: () => API.request('/api/v1/kasir/shift/kasir-list')
    }
});
