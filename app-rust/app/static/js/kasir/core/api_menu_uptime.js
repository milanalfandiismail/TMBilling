// app/static/js/kasir/core/api_menu_uptime.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // 🔗 KANTIN / POS F&B
    menu: {
        list: () => API.request('/api/v1/kasir/menu/'),
        listArchived: () => API.request('/api/v1/kasir/menu/archived'),
        create: (formData) => API.request('/api/v1/kasir/menu/', { method: 'POST', body: formData }),
        update: (id, formData) => API.request(`/api/v1/kasir/menu/${id}`, { method: 'PUT', body: formData }),
        delete: (id) => API.request(`/api/v1/kasir/menu/${id}`, { method: 'DELETE' }),
        restore: (id) => API.request(`/api/v1/kasir/menu/${id}/restore`, { method: 'POST' }),
        deletePermanent: (id) => API.request(`/api/v1/kasir/menu/${id}/permanent`, { method: 'DELETE' }),
        tambahStok: (id, jumlahTambah, catatan = '') => API.request(`/api/v1/kasir/menu/${id}/tambah-stok`, {
            method: 'POST',
            body: JSON.stringify({ jumlah_tambah: jumlahTambah, catatan })
        }),
        stockLogs: (params = {}) => {
            const q = new URLSearchParams();
            if (params.tanggal) q.append('tanggal', params.tanggal);
            if (params.menu_id) q.append('menu_id', params.menu_id);
            if (params.operator) q.append('operator', params.operator);
            if (params.search) q.append('search', params.search);
            if (params.page) q.append('page', params.page);
            if (params.per_page) q.append('per_page', params.per_page);
            const url = '/api/v1/kasir/menu/stock-logs' + (q.toString() ? `?${q}` : '');
            return API.request(url);
        },
        stockLogDates: () => API.request('/api/v1/kasir/menu/stock-logs/dates'),
        checkout: (cartItems, pcKode = null, tunai = 0, kembalian = 0, metodePembayaran = 'Tunai', clientRequestId = null) => API.request('/api/v1/kasir/menu/checkout', {
            method: 'POST',
            body: JSON.stringify({ cart_items: cartItems, pc_kode: pcKode, tunai, kembalian, metode_pembayaran: metodePembayaran, client_request_id: clientRequestId })
        })
    },

    // ???? UPTIME TRACKER
    uptime: {
        daily: (date) => API.request(`/api/v1/kasir/uptime/daily${date ? '?date=' + encodeURIComponent(date) : ''}`),
        range: (start, end) => API.request(`/api/v1/kasir/uptime/range?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`)
    }
});
