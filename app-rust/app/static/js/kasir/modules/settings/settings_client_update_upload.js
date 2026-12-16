// app/static/js/kasir/modules/settings/settings_client_update_upload.js
(function () {
    window.__TM_SettingsClientUpdateParts = window.__TM_SettingsClientUpdateParts || {};
    window.__TM_SettingsClientUpdateParts.upload = {
    async uploadFile(file) {
        if (!file.name.toLowerCase().endsWith('.exe')) {
            Toast.error('File harus berformat biner Windows (.exe)');
            return;
        }

        const expectedShaEl = document.getElementById('client-update-expected-sha256');
        const statusShaEl = document.getElementById('client-update-sha-status');
        let hash = '';
        try {
            if (statusShaEl) statusShaEl.innerText = 'Menghitung SHA-256 file...';
            hash = await this._hashFile(file);
        } catch (e) {
            hash = '';
        }
        if (hash) {
            const diminta = expectedShaEl ? expectedShaEl.value.trim().toLowerCase() : '';
            if (diminta && diminta !== hash) {
                if (statusShaEl) statusShaEl.innerText = 'Tidak sesuai. Hash file: ' + hash;
                Toast.error('SHA-256 file tidak sama dengan hash yang diminta. Unggah dibatalkan.');
                return;
            }
            if (expectedShaEl && !diminta) expectedShaEl.value = hash;
            if (statusShaEl) statusShaEl.innerText = (diminta ? 'Sesuai. Hash: ' : 'SHA-256 file: ') + hash;
        }

        const formData = new FormData();
        formData.append('file', file, 'TMBilling.exe');
        if (hash) formData.append('sha256', hash);

        const progressContainer = document.getElementById('client-update-progress-container');
        const progressBar = document.getElementById('client-update-progress-bar');
        const progressPercentage = document.getElementById('client-update-percentage');
        const progressStatus = document.getElementById('client-update-progress-status');
        const filenameEl = document.getElementById('client-update-filename');

        if (progressContainer) progressContainer.classList.remove('hidden');
        if (filenameEl) filenameEl.innerText = file.name;

        this.isUploading = true;
        this._setDropzoneBusy(true);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/v1/kasir/settings/client-update/upload');

        const csrfToken = typeof API !== 'undefined' && API.csrfToken ? API.csrfToken() : '';
        if (csrfToken) {
            xhr.setRequestHeader('X-CSRFToken', csrfToken);
        }

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                if (progressBar) progressBar.style.width = percent + '%';
                if (progressPercentage) progressPercentage.innerText = percent + '%';
                if (progressStatus) progressStatus.innerText = `Mengunggah: ${percent}% (${(e.loaded / (1024 * 1024)).toFixed(1)}MB / ${(e.total / (1024 * 1024)).toFixed(1)}MB)`;
            }
        };

        const resetFileInput = () => {
            const fileInput = document.getElementById('client-update-file-input');
            if (fileInput) fileInput.value = '';
        };

        xhr.onload = () => {
            this.isUploading = false;
            this._setDropzoneBusy(false);
            resetFileInput();
            if (xhr.status >= 200 && xhr.status < 300) {
                if (progressStatus) progressStatus.innerText = '✓ Biner berhasil disimpan ke server!';
                setTimeout(() => {
                    if (progressContainer) progressContainer.classList.add('hidden');
                    this.refresh();
                }, 1500);
            } else {
                let errText = xhr.status === 413
                    ? 'Ukuran file melebihi batas maksimal server (256 MB)'
                    : 'Gagal mengunggah file';
                try {
                    const resp = JSON.parse(xhr.responseText);
                    if (resp.error) errText = resp.error;
                } catch (_) {}
                Toast.error('Upload gagal: ' + errText);
                if (progressContainer) progressContainer.classList.add('hidden');
            }
        };

        xhr.onerror = () => {
            this.isUploading = false;
            this._setDropzoneBusy(false);
            resetFileInput();
            Toast.error('Terjadi kesalahan jaringan saat mengunggah file');
            if (progressContainer) progressContainer.classList.add('hidden');
        };

        xhr.onabort = () => {
            this.isUploading = false;
            this._setDropzoneBusy(false);
            resetFileInput();
            if (progressContainer) progressContainer.classList.add('hidden');
        };

        xhr.send(formData);
    }
    };
})();
