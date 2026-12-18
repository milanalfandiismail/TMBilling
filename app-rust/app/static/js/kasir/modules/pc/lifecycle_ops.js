(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    async delete(id, kode) {
        const message = `<div class="text-center"><p class="text-xs lg:text-base text-neutral-300 font-semibold mb-1">Hapus permanen PC <span class="font-mono font-bold text-neutral-100">${Utils.escapeHtml(kode || '')}</span>?</p><p class="text-[11px] lg:text-sm text-neutral-500">Unit ini dihapus bersih; riwayat sesi tetap ada tanpa referensi PC.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                const res = await API.pc.delete(id, kode);
                Toast.success(res.message || 'PC berhasil dihapus');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal menghapus PC');
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archive(id) {
        const message = '<div class="text-center"><p class="text-xs lg:text-base text-neutral-300 font-semibold mb-1">Arsipkan PC ini?</p><p class="text-[11px] lg:text-sm text-neutral-500">PC disembunyikan dari daftar aktif, seluruh riwayat tetap utuh.</p></div>';
        Modal.confirm(message, async () => {
            try {
                const res = await API.pc.archive(id);
                Toast.success(res.message || 'PC diarsipkan');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal mengarsipkan PC');
            }
        });
    },

    async addBatch() {
        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const rawPrefix = (get('modal-batch-prefix', 'inp-batch-prefix') || {}).value?.trim().toUpperCase() || 'PC';
        const cleanPrefix = rawPrefix.replace(/[-_]+$/, '');
        const data = {
            prefix: cleanPrefix,
            start_num: parseInt((get('modal-batch-start', 'inp-batch-start') || {}).value || '1'),
            end_num: parseInt((get('modal-batch-end', 'inp-batch-end') || {}).value || '10'),
            grup: (get('modal-batch-grup', 'inp-batch-grup') || {}).value || '',
            ip_start: (get('modal-batch-ip-start', 'inp-batch-ip-start') || {}).value?.trim() || '',
            ip_end: (get('modal-batch-ip-end', 'inp-batch-ip-end') || {}).value?.trim() || ''
        };
        if (data.prefix.length > 6) return Toast.error('Prefix Kode PC maksimal 6 karakter');
        if (data.prefix && !/^[A-Za-z0-9\-_]*$/.test(data.prefix)) return Toast.error('Prefix hanya boleh huruf, angka, (-), dan (_)');
        if (isNaN(data.start_num) || isNaN(data.end_num)) return Toast.error('Nomor urut tidak valid');
        if (data.start_num < 1 || data.end_num > 9999 || String(data.end_num).length > 4 || String(data.start_num).length > 4) {
            return Toast.error('Nomor unit harus antara 1 sampai 9999 (maks 4 digit)');
        }
        if (data.start_num > data.end_num) {
            return Toast.error(`Nomor awal (${data.start_num}) tidak boleh lebih besar dari nomor akhir (${data.end_num})`);
        }
        const maxExpectedKode = data.prefix ? `${data.prefix}-${data.end_num}` : `${data.end_num}`;
        if (maxExpectedKode.length > 11) return Toast.error('Kombinasi prefix dan nomor akhir melebihi 11 karakter');
        if (!data.ip_start || !data.ip_end) return Toast.error('IP Awal dan IP Akhir wajib diisi');

        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (!ipRegex.test(data.ip_start)) return Toast.error('Format IP Address Awal tidak valid (contoh: 192.168.1.101)');
        if (!ipRegex.test(data.ip_end)) return Toast.error('Format IP Address Akhir tidak valid (contoh: 192.168.1.110)');

        const ipToInt = (ip) => ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
        const ipStartInt = ipToInt(data.ip_start);
        const ipEndInt = ipToInt(data.ip_end);

        if (ipStartInt > ipEndInt) {
            return Toast.error(`IP Address Awal (${data.ip_start}) tidak boleh lebih besar dari IP Address Akhir (${data.ip_end})`);
        }

        const ipCount = ipEndInt - ipStartInt + 1;
        const pcCount = data.end_num - data.start_num + 1;
        if (ipCount !== pcCount) {
            return Toast.error(`Rentang IP (${ipCount} IP) tidak sama dengan jumlah unit PC (${pcCount} Unit). Sesuaikan IP Address Akhir!`);
        }

        try {
            const result = await API.pc.batch(data);
            
            if (result.added > 0) {
                Toast.success(`${result.added} PC baru berhasil terdaftar`);
                Modal.closeModal();
            }
            
            if (result.errors && result.errors.length > 0) {
                const errorList = result.errors.map(err => `• ${err}`).join('<br>');
                Toast.error(`<strong>Registrasi Batch Bermasalah:</strong><br>${errorList}`);
            }
            
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    clearForm() {
        ['inp-pc-kode', 'inp-pc-nama', 'inp-pc-ip', 'inp-pc-mac'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    },

    clearBatchForm() {
        const els = {
            'inp-batch-prefix': 'PC',
            'inp-batch-start': '1',
            'inp-batch-end': '10',
            'inp-batch-ip-start': '',
            'inp-batch-ip-end': ''
        };
        for (const [id, val] of Object.entries(els)) {
            const el = document.getElementById(id);
            if (el) el.value = val;
        }
    },

    switchAddMode(mode) {
        const btnSingle = document.getElementById('btn-pc-single');
        const btnBatch = document.getElementById('btn-pc-batch');
        const formSingle = document.getElementById('form-pc-single');
        const formBatch = document.getElementById('form-pc-batch');

        if (!btnSingle || !btnBatch || !formSingle || !formBatch) return;

        if (mode === 'single') {
            btnSingle.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold bg-neutral-100 text-black transition-all';
            btnBatch.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold text-neutral-400 hover:text-neutral-200 transition-all';
            formSingle.classList.remove('hidden');
            formBatch.classList.add('hidden');
        } else {
            btnSingle.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold text-neutral-400 hover:text-neutral-200 transition-all';
            btnBatch.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold bg-neutral-100 text-black transition-all';
            formSingle.classList.add('hidden');
            formBatch.classList.remove('hidden');
        }
    }
    });
})();
