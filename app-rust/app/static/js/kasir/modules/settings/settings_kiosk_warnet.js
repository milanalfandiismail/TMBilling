// app/static/js/kasir/modules/settings/settings_kiosk_warnet.js
(function () {
    window.__TM_SettingsKioskParts = window.__TM_SettingsKioskParts || {};
    window.__TM_SettingsKioskParts.warnet = {
    async saveWarnetTitle() {
        const input = document.getElementById('warnet-title-input');
        const val = input ? input.value.trim() : '';
        try {
            await API.request('/api/v1/kasir/settings/warnet_title', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            Toast.success('Nama warnet berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan nama warnet: ' + err.message);
        }
    },

    async saveWarnetPhone() {
        const input = document.getElementById('warnet-phone-input');
        const val = input ? input.value.trim() : '';
        try {
            await API.request('/api/v1/kasir/settings/warnet_phone', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            Toast.success('Nomor telepon berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan nomor telepon: ' + err.message);
        }
    },

    async saveWarnetAddress() {
        const input = document.getElementById('warnet-address-input');
        const val = input ? input.value.trim() : '';
        try {
            await API.request('/api/v1/kasir/settings/warnet_address', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            Toast.success('Alamat warnet berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan alamat warnet: ' + err.message);
        }
    },

    async saveWarnetFooter() {
        const input = document.getElementById('warnet-footer-input');
        const val = input ? input.value.trim() : '';
        try {
            await API.request('/api/v1/kasir/settings/warnet_footer', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            Toast.success('Pesan kaki struk berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan pesan kaki struk: ' + err.message);
        }
    },

    async saveWarnetGmaps() {
        const input = document.getElementById('warnet-gmaps-input');
        const val = input ? input.value.trim() : '';
        try {
            await API.request('/api/v1/kasir/settings/warnet_gmaps', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            if (typeof this.updateGmapsPreview === 'function') {
                this.updateGmapsPreview();
            }
            Toast.success('Lokasi Google Maps berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan lokasi Google Maps: ' + err.message);
        }
    },

    async saveWarnetAnnouncement() {
        const announcement = this.ckeditorAnnouncementInstance
            ? this.ckeditorAnnouncementInstance.getData()
            : (document.getElementById('warnet-announcement-input')?.value || '');
        try {
            await API.request('/api/v1/kasir/settings/warnet_announcement', {
                method: 'PUT',
                body: JSON.stringify({ value: announcement })
            });
            Toast.success('Aturan & pengumuman Kiosk berhasil disimpan');
        } catch (err) {
            Toast.error('Gagal menyimpan aturan Kiosk: ' + err.message);
        }
    },
    };
})();
