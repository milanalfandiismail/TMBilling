window.SettingsGeneral = window.SettingsGeneral || {};
Object.assign(window.SettingsGeneral, {
    async previewQRIS(input) {
        if (!input.files || !input.files[0]) return;
        const file = input.files[0];

        // 1. Preview instan lokal
        const reader = new FileReader();
        reader.onload = function (e) {
            const preview = document.getElementById('settings-qris-preview');
            if (preview) preview.src = e.target.result;
        };
        reader.readAsDataURL(file);

        // 2. Auto-upload instan ke server
        Toast.info('Mengunggah gambar QRIS...');
        try {
            const formData = new FormData();
            formData.append('qris_image', file);
            const uploadRes = await API.request('/api/v1/kasir/settings/qris', {
                method: 'POST',
                body: formData
            });

            if (uploadRes && uploadRes.qris_url) {
                const preview = document.getElementById('settings-qris-preview');
                if (preview) preview.src = window.API ? API.resolveMediaUrl(uploadRes.qris_url) : uploadRes.qris_url;
                Toast.success('Gambar QRIS berhasil diperbarui');
            } else {
                Toast.success('Gambar QRIS berhasil diunggah');
            }
        } catch (err) {
            Toast.error('Gagal mengunggah QRIS: ' + err.message);
        }
    },

    viewQRIS() {
        const preview = document.getElementById('settings-qris-preview');
        if (!preview || !preview.src) return;
        const modalHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-4 max-w-lg w-full">
                <div class="flex items-center justify-between mb-4 pb-4 border-b border-[#1c1c1c]">
                    <h3 class="text-sm font-bold text-neutral-200 uppercase tracking-wider">Preview QRIS</h3>
                    <button  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-neutral-300 text-xl leading-none">&times;</button>
                </div>
                <div class="flex items-center justify-center">
                    <img src="${preview.src}" class="max-w-full max-h-[70vh] object-contain rounded" alt="QRIS Full Preview">
                </div>
            </div>`;
        Modal.show(modalHtml);
    },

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

    switchKioskPill(view) {
        const views = [
            { id: 'profile', minW: 'min-w-[120px]' },
            { id: 'maps', minW: 'min-w-[120px]' },
            { id: 'announcement', minW: 'min-w-[140px]' },
            { id: 'tv', minW: 'min-w-[120px]' }
        ];

        views.forEach(item => {
            const v = item.id;
            const viewEl = document.getElementById(`kiosk-view-${v}`);
            const pillEl = document.getElementById(`kiosk-pill-${v}`);
            if (!viewEl || !pillEl) return;

            if (v === view) {
                viewEl.classList.remove('hidden');
                pillEl.className = `flex-1 ${item.minW} py-1.5 xl:py-2 2xl:py-2.5 px-3 2xl:px-4 text-xs xl:text-sm 2xl:text-base font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm`;
            } else {
                viewEl.classList.add('hidden');
                pillEl.className = `flex-1 ${item.minW} py-1.5 xl:py-2 2xl:py-2.5 px-3 2xl:px-4 text-xs xl:text-sm 2xl:text-base font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200`;
            }
        });

        if (view === 'maps' && typeof this.updateGmapsPreview === 'function') {
            this.updateGmapsPreview();
        }
    },

    toggleGmapsPreview() {
        const box = document.getElementById('settings-gmaps-preview-box');
        if (box) {
            box.classList.toggle('hidden');
            if (!box.classList.contains('hidden') && typeof this.updateGmapsPreview === 'function') {
                this.updateGmapsPreview();
            }
        }
    },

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

    updateGmapsPreview() {
        const input = document.getElementById('warnet-gmaps-input');
        const previewBox = document.getElementById('settings-gmaps-preview-box');
        const iframeWrapper = document.getElementById('settings-gmaps-iframe-wrapper');
        const statusBadge = document.getElementById('settings-gmaps-status-badge');
        if (!input || !previewBox || !iframeWrapper || !statusBadge) return;

        const val = (input.value || '').trim();
        if (!val) {
            previewBox.classList.add('hidden');
            iframeWrapper.innerHTML = '';
            return;
        }

        let embedUrl = null;
        let navUrl = null;

        if (val.toLowerCase().includes('<iframe')) {
            const match = val.match(/src=["']([^"']+)["']/i);
            if (match && (match[1].startsWith('http://') || match[1].startsWith('https://'))) {
                embedUrl = match[1];
            }
        } else if (val.startsWith('https://www.google.com/maps/embed') || val.startsWith('http://www.google.com/maps/embed')) {
            embedUrl = val;
        } else if (val.startsWith('https://maps.app.goo.gl/') || val.startsWith('http://maps.app.goo.gl/') || val.startsWith('https://goo.gl/maps/') || val.startsWith('http://goo.gl/maps/')) {
            navUrl = val;
        } else if ((val.includes('google.com/maps') || val.includes('maps.google.com')) && (val.startsWith('http://') || val.startsWith('https://'))) {
            navUrl = val;
            if (val.includes('output=embed')) {
                embedUrl = val;
            }
        }

        previewBox.classList.remove('hidden');
        if (embedUrl) {
            statusBadge.textContent = 'Embed Aktif';
            statusBadge.className = 'text-[9px] font-mono text-emerald-400';
            iframeWrapper.innerHTML = '';
            const mapIframe = document.createElement('iframe');
            mapIframe.src = embedUrl.startsWith('https://') ? embedUrl : 'about:blank';
            mapIframe.className = 'w-full h-full border-0 rounded';
            mapIframe.allowFullscreen = true;
            mapIframe.loading = 'lazy';
            mapIframe.referrerPolicy = 'no-referrer-when-downgrade';
            iframeWrapper.appendChild(mapIframe);
        } else if (navUrl) {
            statusBadge.textContent = 'Link Navigasi';
            statusBadge.className = 'text-[9px] font-mono text-sky-400';
            const safeNav = window.Utils && Utils.escapeHtml ? Utils.escapeHtml(navUrl) : navUrl.replace(/"/g, '&quot;');
            // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
            iframeWrapper.innerHTML = `
                <div class="text-center p-4 space-y-2">
                    <p class="text-xs text-neutral-300 font-medium">Link share Google Maps terdeteksi.</p>
                    <a href="${safeNav}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#252525] border border-[#2e2e2e] text-emerald-400 text-xs font-bold rounded transition-colors">
                        Buka Tautan Peta ↗
                    </a>
                </div>
            `;
        } else {
            statusBadge.textContent = 'Format Tidak Dikenali';
            statusBadge.className = 'text-[9px] font-mono text-amber-400';
            iframeWrapper.innerHTML = `
                <div class="text-center p-4 text-xs text-amber-400/90">
                    Format tautan/iframe tidak dikenali. Pastikan menyalin kode &lt;iframe src="..."&gt; atau URL Google Maps valid.
                </div>
            `;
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

});