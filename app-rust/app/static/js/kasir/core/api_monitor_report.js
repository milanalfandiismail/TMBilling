// app/static/js/kasir/core/api_monitor_report.js
window.__TM_ApiParts = window.__TM_ApiParts || {};

Object.assign(window.__TM_ApiParts, {
    // 🔗 MONITOR & REMOTE ACTION
    monitor: {
        remote: (pcId, action) => API.request(`/api/v1/kasir/monitor/remote/${pcId}/${action}`, { method: 'POST' }),
        remoteBatch: (pcIds, action) => API.request('/api/v1/kasir/monitor/remote/batch', { method: 'POST', body: JSON.stringify({ pc_ids: pcIds, action }) }),
        triggerScreenshot: pcId => API.request(`/api/v1/kasir/monitor/screenshot/${pcId}`, { method: 'POST' }),
        all: () => API.request('/api/v1/kasir/monitor/all'),
        hardware: (pcId) => API.request(`/api/v1/kasir/monitor/hardware/${pcId}`),
        delete: (id) => API.request(`/api/v1/kasir/monitor/${id}`, { method: 'DELETE' }),
        processesKill: (pcId, processName) => API.request(`/api/v1/kasir/monitor/processes/${pcId}/kill`, {
            method: 'POST',
            body: JSON.stringify({ process_name: processName })
        }),
        processesTrigger: (pcId) => API.request(`/api/v1/kasir/monitor/processes/${pcId}/trigger`, { method: 'POST' }),
        registerBaseline: (pcId) => API.request(`/api/v1/kasir/monitor/register/${pcId}`, { method: 'POST' })
    },


    // 🔗 LAPORAN & LOG
    report: {
        harian: () => API.request('/api/v1/kasir/report/laporan-harian'),
        byTanggal: (tanggal, kasirId = '', page = 1, perPage = 10, metodePembayaran = '', q = '') => {
            let url = `/api/v1/kasir/report/laporan/billing?tanggal=${encodeURIComponent(tanggal)}&page=${page}&per_page=${perPage}`;
            if (kasirId) url += `&kasir_id=${kasirId}`;
            if (metodePembayaran) url += `&metode_pembayaran=${metodePembayaran}`;
            if (q) url += `&q=${encodeURIComponent(q)}`;
            return API.request(url);
        },
        kantinByTanggal: (tanggal, kasirId = '', page = 1, perPage = 12, metodePembayaran = '', q = '') => {
            let url = `/api/v1/kasir/report/laporan/kantin?tanggal=${encodeURIComponent(tanggal)}&page=${page}&per_page=${perPage}`;
            if (kasirId) url += `&kasir_id=${kasirId}`;
            if (metodePembayaran) url += `&metode_pembayaran=${metodePembayaran}`;
            if (q) url += `&q=${encodeURIComponent(q)}`;
            return API.request(url);
        },
        tanggalList: () => API.request('/api/v1/kasir/report/tanggal'),
        kasirList: () => API.request('/api/v1/kasir/report/kasir-list'),
        strukMenu: (tMenuId) => API.request(`/api/v1/kasir/report/struk/menu/${tMenuId}`),
        logs: (filter = '', limit = 500, kategori = '') => {
            const q = new URLSearchParams();
            if (filter) q.append('filter', filter);
            if (limit) q.append('limit', limit);
            if (kategori) q.append('kategori', kategori);
            return API.request(`/api/v1/kasir/report/log?${q}`);
        },
        clearLogs: (archive = true) => API.request('/api/v1/kasir/report/log/clear', {
            method: 'POST',
            body: JSON.stringify({ archive })
        }),
        clearTransactions: () => API.request('/api/v1/kasir/report/transaksi/clear', { method: 'POST' }),
        deleteTransaction: (id) => API.request(`/api/v1/kasir/report/transaksi/${id}`, { method: 'DELETE' }),
        deleteByDate: (tanggal) => API.request(`/api/v1/kasir/report/transaksi/by-date/${encodeURIComponent(tanggal)}`, { method: 'DELETE' }),
        exportLogsUrl: (filter = '') => {
            let url = '/api/v1/kasir/report/log/export';
            if (filter) url += `?filter=${encodeURIComponent(filter)}`;
            return url;
        }
    }
});
