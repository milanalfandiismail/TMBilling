// app/static/js/kasir/modules/settings/settings_client_update_events.js
(function () {
    window.__TM_SettingsClientUpdateParts = window.__TM_SettingsClientUpdateParts || {};
    window.__TM_SettingsClientUpdateParts.events = {
    init() {
        this.bindEvents();
        this.refresh();
    },

    bindEvents() {
        const dropzone = document.getElementById('client-update-dropzone');
        const fileInput = document.getElementById('client-update-file-input');

        if (!dropzone || !fileInput) return;

        dropzone.addEventListener('click', () => {
            if (!this.isUploading) fileInput.click();
        });

        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('border-emerald-500', 'bg-[#121212]');
        });

        ['dragleave', 'dragend'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('border-emerald-500', 'bg-[#121212]');
            });
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('border-emerald-500', 'bg-[#121212]');

            if (this.isUploading) return;
            const files = e.dataTransfer.files;
            if (files && files.length > 0) {
                this.uploadFile(files[0]);
            }
        });
    },

    onFileSelected(input) {
        if (input.files && input.files.length > 0) {
            this.uploadFile(input.files[0]);
        }
    },

    copySha256() {
        if (this.packageInfo && this.packageInfo.sha256) {
            navigator.clipboard.writeText(this.packageInfo.sha256).then(() => {
                const btn = document.getElementById('btn-copy-sha256');
                if (btn) {
                    const original = btn.innerText;
                    btn.innerText = 'Disalin!';
                    setTimeout(() => btn.innerText = original, 2000);
                }
            });
        }
    },

    confirmDelete() {
        if (!confirm('Apakah Anda yakin ingin menghapus paket update TMBilling.exe dari server?')) return;
        API.request('/api/v1/kasir/settings/client-update', { method: 'DELETE' })
            .then(res => {
                if (res && res.success) {
                    this.refresh();
                } else {
                    Toast.error('Gagal menghapus: ' + (res.error || 'Unknown error'));
                }
            })
            .catch(err => Toast.error('Error: ' + err.message));
    },

    confirmBroadcast() {
        if (!confirm('Kirim sinyal update ke SEMUA PC yang sedang online sekarang?\n\nKlien akan mengunduh paket dan melakukan restart otomatis dalam ~5 detik.')) return;
        API.request('/api/v1/kasir/settings/client-update/broadcast', { method: 'POST', body: JSON.stringify({}) })
            .then(res => {
                if (res && res.success) {
                    Toast.success(res.message || 'Sinyal update dikirim ke semua PC online.');
                } else {
                    Toast.error('Gagal: ' + (res.error || 'Unknown error'));
                }
            })
            .catch(err => Toast.error('Error: ' + err.message));
    }
    };
})();
