(function () {
    window.__TM_TVStaticParts = window.__TM_TVStaticParts || {};
    window.__TM_TVStaticParts.playlists = {
    buildAllPlaylists() {
        if (!this.data) return;
        const config = this.getBatchConfig();

        // 1. Build Playlist Paket Billing
        this.buildPromoPlaylist(config.promoChunkSize);

        // 2. Build Playlist PC Map
        this.buildPcPlaylist(config.pcChunkSize);

        // 3. Build Playlist Kantin Menu
        this.buildKantinPlaylist(config.kantinChunkSize);
    },

    buildPromoPlaylist(chunkSize) {
        const promos = this.data.promos || [];
        if (promos.length === 0) {
            this.promoPlaylist = [];
            return;
        }

        // Kelompokkan paket berdasarkan grup
        const promoGroups = {};
        promos.forEach(p => {
            const g = p.grup || 'Reguler';
            if (!promoGroups[g]) promoGroups[g] = [];
            promoGroups[g].push(p);
        });

        const groupNames = Object.keys(promoGroups).sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
        );

        const playlist = [];
        groupNames.forEach(g => {
            const items = promoGroups[g] || [];
            items.sort((a, b) => (a.durasi_menit || 0) - (b.durasi_menit || 0) || (a.harga || 0) - (b.harga || 0));

            const groupColor = (this.data.grup_meta && this.data.grup_meta[g] && this.data.grup_meta[g].warna) || '#3b82f6';
            const totalPages = Math.ceil(items.length / chunkSize);

            for (let i = 0; i < totalPages; i++) {
                const chunk = items.slice(i * chunkSize, (i + 1) * chunkSize);
                playlist.push({
                    groupName: g,
                    groupColor,
                    pageIndex: i + 1,
                    totalPages,
                    items: chunk
                });
            }
        });

        this.promoPlaylist = playlist;
        if (this.currentPromoIndex >= this.promoPlaylist.length) {
            this.currentPromoIndex = 0;
        }
    },

    buildPcPlaylist(chunkSize) {
        const pcs = this.data.pc_list || [];
        if (pcs.length === 0) {
            this.pcPlaylist = [];
            return;
        }

        // Jika seluruh PC muat dalam 1 halaman batch, satukan langsung (100% statis tanpa cycle)
        if (pcs.length <= chunkSize) {
            this.pcPlaylist = [{
                isAllSingleView: true,
                groupName: 'Semua PC',
                pageIndex: 1,
                totalPages: 1,
                pcs: pcs
            }];
            this.currentPcIndex = 0;
            return;
        }

        // Kelompokkan PC berdasarkan grup
        const pcGroups = {};
        pcs.forEach(pc => {
            const g = pc.grup || 'Reguler';
            if (!pcGroups[g]) pcGroups[g] = [];
            pcGroups[g].push(pc);
        });

        const groupNames = Object.keys(pcGroups).sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
        );

        const playlist = [];
        groupNames.forEach(g => {
            const groupPcs = pcGroups[g] || [];
            groupPcs.sort((a, b) =>
                (a.kode || a.nama || '').localeCompare(b.kode || b.nama || '', undefined, { numeric: true, sensitivity: 'base' })
            );

            const groupColor = (this.data.grup_meta && this.data.grup_meta[g] && this.data.grup_meta[g].warna) || '#3b82f6';
            const totalPages = Math.ceil(groupPcs.length / chunkSize);

            for (let i = 0; i < totalPages; i++) {
                const chunk = groupPcs.slice(i * chunkSize, (i + 1) * chunkSize);
                playlist.push({
                    isAllSingleView: false,
                    groupName: g,
                    groupColor,
                    pageIndex: i + 1,
                    totalPages,
                    pcs: chunk
                });
            }
        });

        this.pcPlaylist = playlist;
        if (this.currentPcIndex >= this.pcPlaylist.length) {
            this.currentPcIndex = 0;
        }
    },

    buildKantinPlaylist(chunkSize) {
        const items = this.data.menu_items || [];
        if (items.length === 0) {
            this.kantinPlaylist = [];
            return;
        }

        const totalPages = Math.ceil(items.length / chunkSize);
        const playlist = [];

        for (let i = 0; i < totalPages; i++) {
            const chunk = items.slice(i * chunkSize, (i + 1) * chunkSize);
            playlist.push({
                pageIndex: i + 1,
                totalPages,
                items: chunk
            });
        }

        this.kantinPlaylist = playlist;
        if (this.currentKantinIndex >= this.kantinPlaylist.length) {
            this.currentKantinIndex = 0;
        }
    }
    };
})();
