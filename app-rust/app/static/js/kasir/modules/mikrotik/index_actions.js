window.__TMMikrotik = window.__TMMikrotik || {};
window.__TMMikrotik.actions = {
    testConnection: function () {
        const host = document.getElementById('mikrotik-host').value.trim();
        const portStr = document.getElementById('mikrotik-port').value.trim() || '8728';
        const username = document.getElementById('mikrotik-username').value.trim();
        const password = document.getElementById('mikrotik-password').value;

        if (!host || !username) {
            Toast.show('Host dan Username tidak boleh kosong', 'error');
            return;
        }
        const portNum = parseInt(portStr, 10);
        if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
            Toast.show('Port MikroTik harus antara 1 sampai 65535', 'error');
            return;
        }
        if (username.length > 64) {
            Toast.show('Username MikroTik maksimal 64 karakter', 'error');
            return;
        }

        Toast.show('Menguji koneksi...', 'info');

        API.request('/api/v1/kasir/mikrotik/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host, port: portStr, username, password })
        })
            .then(data => {
                if (data.success) {
                    Toast.show(data.message || 'Koneksi MikroTik Berhasil', 'success');
                } else {
                    Toast.show(data.error || 'Gagal terhubung ke MikroTik', 'error');
                }
            })
            .catch(err => {
                Toast.show(err.message || 'Terjadi kesalahan jaringan', 'error');
            });
    },

    syncAllMembers: function () {
        if (!confirm('Apakah Anda yakin ingin menyelaraskan semua member TMBilling ke MikroTik Hotspot secara massal? Ini mungkin membutuhkan waktu beberapa saat di latar belakang.')) {
            return;
        }

        Toast.show('Memicu sinkronisasi massal...', 'info');

        API.request('/api/v1/kasir/mikrotik/sync_all', {
            method: 'POST'
        })
            .then(res => {
                if (res.success) {
                    Toast.show(res.message || 'Sinkronisasi massal berjalan', 'success');
                } else {
                    Toast.show(res.error || 'Gagal memicu sinkronisasi', 'error');
                }
            })
            .catch(err => {
                Toast.show('Terjadi kesalahan jaringan', 'error');
            });
    }
};
