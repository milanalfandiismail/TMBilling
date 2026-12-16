// app/static/js/kasir/modules/settings/settings_kiosk_actions.js
(function () {
    window.__TM_SettingsKioskParts = window.__TM_SettingsKioskParts || {};
    window.__TM_SettingsKioskParts.actions = {
    async saveKioskSettings() {
        const title = document.getElementById('warnet-title-input')?.value || '';
        const address = document.getElementById('warnet-address-input')?.value || '';
        const phone = document.getElementById('warnet-phone-input')?.value || '';
        const footer = document.getElementById('warnet-footer-input')?.value || '';
        const gmaps = document.getElementById('warnet-gmaps-input')?.value || '';
        const announcement = this.ckeditorAnnouncementInstance
            ? this.ckeditorAnnouncementInstance.getData()
            : (document.getElementById('warnet-announcement-input')?.value || '');

        Toast.success('Menyimpan pengaturan Kiosk...');
        try {
            // 1. Simpan judul
            await API.request('/api/v1/kasir/settings/warnet_title', {
                method: 'PUT',
                body: JSON.stringify({ value: title })
            });

            // 2. Simpan alamat warnet
            await API.request('/api/v1/kasir/settings/warnet_address', {
                method: 'PUT',
                body: JSON.stringify({ value: address })
            });

            // 3. Simpan nomor telepon
            await API.request('/api/v1/kasir/settings/warnet_phone', {
                method: 'PUT',
                body: JSON.stringify({ value: phone })
            });

            // 4. Simpan pesan kaki struk
            await API.request('/api/v1/kasir/settings/warnet_footer', {
                method: 'PUT',
                body: JSON.stringify({ value: footer })
            });

            // 5. Simpan Google Maps
            await API.request('/api/v1/kasir/settings/warnet_gmaps', {
                method: 'PUT',
                body: JSON.stringify({ value: gmaps })
            });

            // 6. Simpan pengumuman
            await API.request('/api/v1/kasir/settings/warnet_announcement', {
                method: 'PUT',
                body: JSON.stringify({ value: announcement })
            });

// QRIS upload kini mandiri di subtab pembayaran (previewQRIS auto-upload)

            Toast.success('Pengaturan Kiosk berhasil disimpan');
            await this.load(true); // Refresh data
        } catch (err) {
            Toast.error('Gagal menyimpan pengaturan Kiosk: ' + err.message);
        }
    },

    async saveTVSignageSettings() {
        const runningTextEl = document.getElementById('tv-running-text');
        const runningText = runningTextEl ? runningTextEl.value : '';

        Toast.success('Menyimpan pengaturan TV Signage...');
        try {
            await API.request('/api/v1/kasir/settings/tv_running_text', {
                method: 'PUT',
                body: JSON.stringify({ value: runningText })
            });

            Toast.success('Pengaturan TV Signage berhasil disimpan');
            await this.load(true);
        } catch (err) {
            Toast.error('Gagal menyimpan pengaturan TV Signage: ' + err.message);
        }
    },
    };
})();
