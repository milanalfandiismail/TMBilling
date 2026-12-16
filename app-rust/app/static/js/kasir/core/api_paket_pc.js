// app/static/js/kasir/core/api_paket_pc.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // 🔗 KELOLA PAKET
    paket: {
        list: (params = {}) => {
            const q = new URLSearchParams();
            if (params.aktif_only) q.append('aktif', 'true');
            if (params.grup) q.append('grup', params.grup);
            if (params.grup_id) q.append('grup_id', params.grup_id);
            if (params.q) q.append('q', params.q);
            if (params.page) q.append('page', params.page);
            if (params.per_page) q.append('per_page', params.per_page);

            const queryString = q.toString();
            const url = '/api/v1/kasir/paket/' + (queryString ? `?${queryString}` : '');
            return API.request(url);
        },
        create: data => API.request('/api/v1/kasir/paket/', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => API.request(`/api/v1/kasir/paket/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id, confirm) => API.request(`/api/v1/kasir/paket/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
        archive: id => API.request(`/api/v1/kasir/paket/${id}/archive`, { method: 'POST' })
    },

    // 🔗 KELOLA PC
    pc: {
        list: (params = {}) => {
            const q = new URLSearchParams();
            if (params.q) q.append('q', params.q);
            if (params.grup_id) q.append('grup_id', params.grup_id);
            if (params.page) q.append('page', params.page);
            if (params.per_page) q.append('per_page', params.per_page);

            const queryString = q.toString();
            const url = '/api/v1/kasir/pc/' + (queryString ? `?${queryString}` : '');
            return API.request(url);
        },
        create: data => API.request('/api/v1/kasir/pc/', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => API.request(`/api/v1/kasir/pc/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id, confirm) => API.request(`/api/v1/kasir/pc/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
        archive: id => API.request(`/api/v1/kasir/pc/${id}/archive`, { method: 'POST' }),
        batch: data => API.request('/api/v1/kasir/pc/batch', { method: 'POST', body: JSON.stringify(data) }),
        wol: (pcIds) => API.request('/api/v1/kasir/pc/wol', { method: 'POST', body: JSON.stringify({ pc_ids: pcIds }) }),
        wolMac: (macAddresses) => API.request('/api/v1/kasir/pc/wol', { method: 'POST', body: JSON.stringify({ mac_addresses: macAddresses }) })
    }
});
