// app/static/js/kasir/core/api_member.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // 🔗 KELOLA MEMBER
    member: {
        list: (params = {}) => {
            const q = new URLSearchParams();
            if (params.q) q.append('q', params.q);
            if (params.grup_id) q.append('grup_id', params.grup_id);
            if (params.page) q.append('page', params.page);
            if (params.per_page) q.append('per_page', params.per_page);
            if (params.sort_by) q.append('sort_by', params.sort_by);
            if (params.order) q.append('order', params.order);
            const url = '/api/v1/kasir/member/' + (q.toString() ? `?${q}` : '');
            return API.request(url);
        },
        get: id => API.request(`/api/v1/kasir/member/${id}`),
        getPaket: (memberId) => API.request(`/api/v1/kasir/member/${memberId}/paket`),
        create: data => API.request('/api/v1/kasir/member/', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => API.request(`/api/v1/kasir/member/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id, confirm) => API.request(`/api/v1/kasir/member/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
        archive: id => API.request(`/api/v1/kasir/member/${id}/archive`, { method: 'POST' }),
        tambahWaktu: (memberId, paketIdOrPayload, qty = 1, metodePembayaran = 'Tunai', clientRequestId = null) => {
            if (paketIdOrPayload && typeof paketIdOrPayload === 'object') {
                const payload = { metode_pembayaran: metodePembayaran, ...paketIdOrPayload, client_request_id: clientRequestId };
                return API.request('/api/v1/kasir/member/tambah-waktu', { method: 'POST', body: JSON.stringify(payload) });
            }
            return API.request('/api/v1/kasir/member/tambah-waktu', { method: 'POST', body: JSON.stringify({ member_id: memberId, paket_id: paketIdOrPayload, qty, metode_pembayaran: metodePembayaran, client_request_id: clientRequestId }) });
        },
        refundPaket: (memberId, transaksiId) => API.request('/api/v1/kasir/member/refund-paket', {
            method: 'POST',
            body: JSON.stringify({ member_id: memberId, transaksi_id: transaksiId })
        }),
    },
});
