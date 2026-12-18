(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    async add() {
        const prefixEl = document.getElementById('modal-pc-prefix');
        const numberEl = document.getElementById('modal-pc-number');
        let kode = '';

        if (prefixEl || numberEl) {
            const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
            let number = (numberEl?.value || '').trim();
            if (!number) return Toast.error('Nomor Unit wajib diisi');
            if (number.length > 4) return Toast.error('Nomor Unit maksimal 4 digit (1-9999)');
            if (isNaN(parseInt(number)) || parseInt(number) < 1 || parseInt(number) > 9999) return Toast.error('Nomor Unit harus angka antara 1 sampai 9999');
            kode = prefix ? `${prefix}-${number}` : number;
        } else {
            const kodeInput = document.getElementById('modal-pc-kode') || document.getElementById('inp-pc-kode');
            kode = (kodeInput?.value || '').trim().toUpperCase();
        }

        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const data = {
            kode: kode,
            nama: (get('modal-pc-nama', 'inp-pc-nama') || {}).value?.trim() || '',
            ip_address: (get('modal-pc-ip', 'inp-pc-ip') || {}).value?.trim() || '',
            mac_address: ((get('modal-pc-mac', 'inp-pc-mac') || {}).value?.trim() || '').toUpperCase(),
            grup: (get('modal-pc-grup', 'inp-pc-grup') || {}).value || ''
        };
        if (!data.kode) return Toast.error('Kode PC wajib diisi');
        if (data.kode.length > 11) return Toast.error('Kode PC maksimal 11 karakter');
        if (!/^[A-Za-z0-9\-_]+$/.test(data.kode)) return Toast.error('Kode PC hanya boleh huruf, angka, (-), dan (_)');
        if (data.ip_address && !Utils.isValidIP(data.ip_address)) return Toast.error('Format IP Address tidak valid (contoh: 192.168.1.10)');
        if (data.mac_address && !Utils.isValidMAC(data.mac_address)) return Toast.error('Format MAC Address tidak valid (contoh: AA:BB:CC:DD:EE:FF)');
        try {
            await API.pc.create(data);
            Toast.success(`PC ${data.kode} berhasil ditambahkan`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async edit(id) {
        try {
            const [pcResponse, grupResponse] = await Promise.all([
                API.pc.list(),
                API.grup.list()
            ]);
            const listPc = pcResponse.pc_list || [];
            const pc = listPc.find(p => p.id === id);
            if (!pc) return Toast.error('PC tidak ditemukan');
            const groups = (grupResponse.grup || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this.showEditModal(pc, groups);
        } catch (err) {
            Toast.error('Gagal mengambil data');
        }
    },

    async doEdit(id) {
        const data = {
            kode: document.getElementById('edit-pc-kode').value.trim().toUpperCase(),
            nama: document.getElementById('edit-pc-nama').value.trim(),
            ip_address: document.getElementById('edit-pc-ip').value.trim(),
            mac_address: document.getElementById('edit-pc-mac').value.trim().toUpperCase(),
            grup: document.getElementById('edit-pc-grup').value
        };
        if (!data.kode) return Toast.error('Kode PC wajib diisi');
        if (data.kode.length > 11) return Toast.error('Kode PC maksimal 11 karakter');
        if (!/^[A-Za-z0-9\-_]+$/.test(data.kode)) return Toast.error('Kode PC hanya boleh huruf, angka, (-), dan (_)');
        if (data.ip_address && !Utils.isValidIP(data.ip_address)) return Toast.error('Format IP Address tidak valid (contoh: 192.168.1.10)');
        if (data.mac_address && !Utils.isValidMAC(data.mac_address)) return Toast.error('Format MAC Address tidak valid (contoh: AA:BB:CC:DD:EE:FF)');
        try {
            await API.pc.update(id, data);
            Toast.success('Data PC berhasil diperbarui');
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },
    });
})();
