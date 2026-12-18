// app/static/js/kasir/modules/settings/settings_kiosk_timezone.js
(function () {
    window.__TM_SettingsKioskParts = window.__TM_SettingsKioskParts || {};
    window.__TM_SettingsKioskParts.timezone = {
    _populateTimezoneSelect(selected) {
        const select = document.getElementById('timezone-select');
        if (!select) return;

        const zones = [
            { value: 'Asia/Jakarta', label: 'WIB (UTC+7) — Jakarta, Sumatra, Jawa' },
            { value: 'Asia/Makassar', label: 'WITA (UTC+8) — Makassar, Bali, Sulawesi' },
            { value: 'Asia/Jayapura', label: 'WIT (UTC+9) — Jayapura, Maluku, Papua' },
            { value: 'Asia/Kuala_Lumpur', label: 'MYT (UTC+8) — Malaysia' },
            { value: 'Asia/Singapore', label: 'SGT (UTC+8) — Singapore' },
            { value: 'Asia/Ho_Chi_Minh', label: 'ICT (UTC+7) — Vietnam' },
            { value: 'Asia/Bangkok', label: 'ICT (UTC+7) — Thailand' },
            { value: 'Asia/Manila', label: 'PHT (UTC+8) — Philippines' },
            { value: 'Europe/London', label: 'GMT/BST (UTC+0/1) — UK' },
            { value: 'Europe/Berlin', label: 'CET/CEST (UTC+1/2) — Germany' },
            { value: 'America/New_York', label: 'EST/EDT (UTC-5/4) — New York' },
            { value: 'Asia/Tokyo', label: 'JST (UTC+9) — Japan' },
            { value: 'Australia/Sydney', label: 'AEST/AEDT (UTC+10/11) — Sydney' },
        ];

        select.innerHTML = zones.map(z =>
            `<option value="${z.value}" ${z.value === (selected || 'Asia/Makassar') ? 'selected' : ''}>${z.label}</option>`
        ).join('');
    },

    async saveTimezone() {
        const val = document.getElementById('timezone-select').value;
        await this._runSaveButton('btn-save-timezone', async () => {
            try {
                await API.request('/api/v1/kasir/settings/timezone', {
                    method: 'PUT',
                    body: JSON.stringify({ value: val })
                });
                Toast.success('Timezone berhasil diperbarui');
                this._terapkanTimezone(val);
            } catch (err) {
                Toast.error('Gagal menyimpan timezone: ' + err.message);
            }
        });
    },

    _labelTimezone(val) {
        const map = {
            'Asia/Jakarta': 'WIB',
            'Asia/Makassar': 'WITA',
            'Asia/Jayapura': 'WIT',
            'Asia/Kuala_Lumpur': 'MYT',
            'Asia/Singapore': 'SGT',
            'Asia/Hong_Kong': 'HKT',
            'Asia/Ho_Chi_Minh': 'ICT'
        };
        if (map[val]) return map[val];
        const bagian = String(val || '').split('/');
        return bagian[bagian.length - 1] || 'WITA';
    },

    _terapkanTimezone(val) {
        const label = this._labelTimezone(val);
        document.querySelectorAll('[data-timezone]').forEach(el => {
            el.dataset.timezone = val;
            el.dataset.timezoneLabel = label;
        });
        window.__tmTz = { name: val, label: label };
        if (typeof Dashboard !== 'undefined' && typeof Dashboard.updateTime === 'function') Dashboard.updateTime();
    },
    };
})();
