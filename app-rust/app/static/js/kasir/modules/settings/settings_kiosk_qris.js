// app/static/js/kasir/modules/settings/settings_kiosk_qris.js
(function () {
    window.__TM_SettingsKioskParts = window.__TM_SettingsKioskParts || {};
    window.__TM_SettingsKioskParts.qris = {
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
    };
})();
