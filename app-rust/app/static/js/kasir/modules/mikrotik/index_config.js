window.__TMMikrotik = window.__TMMikrotik || {};
window.__TMMikrotik.config = {
    toggleIntegration: function (checkbox) {
        const isEnabled = checkbox.checked;
        const host = document.getElementById('mikrotik-host').value.trim();
        const port = document.getElementById('mikrotik-port').value.trim() || '8728';
        const username = document.getElementById('mikrotik-username').value.trim();
        const password = document.getElementById('mikrotik-password').value;
        const profile = document.getElementById('mikrotik-profile').value.trim() || 'default';
        
        API.request('/api/v1/kasir/mikrotik/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                enabled: isEnabled,
                host: host,
                port: port,
                username: username,
                password: password,
                hotspot_profile: profile
            })
        })
            .then(data => {
                if (data.success) {
                    Toast.show(checkbox.checked ? 'Integrasi MikroTik Diaktifkan' : 'Integrasi MikroTik Dinonaktifkan', 'success');
                    MikrotikModule.updateUIState();
                } else {
                    Toast.show(data.error || 'Gagal mengubah status', 'error');
                    checkbox.checked = !checkbox.checked; // Revert
                    MikrotikModule.updateUIState();
                }
            })
            .catch(err => {
                Toast.show('Terjadi kesalahan', 'error');
                checkbox.checked = !checkbox.checked; // Revert
                MikrotikModule.updateUIState();
            });
    },

    saveConfig: function () {
        const isEnabled = document.getElementById('mikrotik-enabled').checked;
        const host = document.getElementById('mikrotik-host').value.trim();
        const portStr = document.getElementById('mikrotik-port').value.trim() || '8728';
        const username = document.getElementById('mikrotik-username').value.trim();
        const password = document.getElementById('mikrotik-password').value;
        const profile = document.getElementById('mikrotik-profile').value.trim() || 'default';

        if (isEnabled) {
            if (!host) {
                Toast.show('Host / IP MikroTik wajib diisi', 'error');
                return;
            }
            const portNum = parseInt(portStr, 10);
            if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
                Toast.show('Port MikroTik harus antara 1 sampai 65535', 'error');
                return;
            }
            if (!username || username.length < 1 || username.length > 64) {
                Toast.show('Username MikroTik harus antara 1 sampai 64 karakter', 'error');
                return;
            }
            if (profile.length > 64) {
                Toast.show('Hotspot profile maksimal 64 karakter', 'error');
                return;
            }
        }

        API.request('/api/v1/kasir/mikrotik/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                enabled: isEnabled,
                host: host,
                port: portStr,
                username: username,
                password: password,
                hotspot_profile: profile
            })
        })
            .then(res => {
                if (res.success) {
                    Toast.show('Pengaturan MikroTik berhasil disimpan', 'success');
                } else {
                    Toast.show(res.error || 'Gagal menyimpan pengaturan', 'error');
                }
            })
            .catch(err => {
                Toast.show('Gagal menyimpan pengaturan', 'error');
            });
    }
};
