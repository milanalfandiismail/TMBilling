// app/static/js/public/tv_static.js

/**
 * TV Static Signage Dashboard (Widescreen 16:9 No-Scale & No-Scroll)
 * Dilengkapi Independent Conditional Cycling, Paginasi Batch Bebas Truncate,
 * serta Harmonisasi Warna Status PC (100% konsisten dengan /public livepc).
 */
class TVStaticSignage {
    constructor() {
        this.data = null;

        // State untuk Independent Playlists
        this.promoPlaylist = [];
        this.currentPromoIndex = 0;
        this.promoTimer = null;

        this.pcPlaylist = [];
        this.currentPcIndex = 0;
        this.pcTimer = null;

        this.kantinPlaylist = [];
        this.currentKantinIndex = 0;
        this.kantinTimer = null;

        const getLayoutKey = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            const wKey = w >= 1536 ? '2xl' : (w >= 1280 ? 'xl' : (w >= 1024 ? 'lg' : 'sm'));
            const hKey = h < 850 ? 'low' : 'norm';
            return `${wKey}-${hKey}`;
        };

        this.lastLayoutKey = getLayoutKey();

        this.clockInterval = null;
        this.pollInterval = null;
        this.resizeHandler = null;
        this.init();
    }

    init() {
        this.updateClock();
        this.clockInterval = setInterval(() => this.updateClock(), 1000);

        this.fetchData();
        this.pollInterval = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            this.fetchData();
        }, 10000);

        // Window resize listener untuk menyesuaikan kapasitas batch layar (lebar & tinggi)
        this.resizeHandler = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            const wKey = w >= 1536 ? '2xl' : (w >= 1280 ? 'xl' : (w >= 1024 ? 'lg' : 'sm'));
            const hKey = h < 850 ? 'low' : 'norm';
            const currentKey = `${wKey}-${hKey}`;
            if (currentKey !== this.lastLayoutKey) {
                this.lastLayoutKey = currentKey;
                if (this.data) {
                    this.buildAllPlaylists();
                    this.renderAll();
                }
            }
        };
        window.addEventListener('resize', this.resizeHandler);
    }

    /**
     * Konfigurasi Kapasitas Batch Berdasarkan Breakpoints Standar Tailwind CSS & Tinggi Layar
     * - 2xl (>= 1536px, Smart TV 1080p & 4K): 8 paket (2 kolom), 20 PC (5 kolom), 8 menu.
     * - xl (1280px - 1535px, Monitor Lebar): 4 paket (1 kolom), 16 PC (4 kolom), 4 menu.
     * - lg (1024px - 1279px, Monitor Kompak/1024p): 3/4 paket (1 kolom), 12 PC (3 kolom), 3/4 menu.
     * - sm (< 1024px): 3/4 paket (1 kolom), 8 PC (2 kolom), 3/4 menu.
     */
    getBatchConfig() {
        const w = window.innerWidth;
        const h = window.innerHeight;

        const is2xl = w >= 1536;
        const isXl = w >= 1280 && w < 1536;
        const isLg = w >= 1024 && w < 1280;

        const isLowHeight = h < 850;
        const compactChunk = isLowHeight ? 3 : 4;

        if (is2xl) {
            return {
                promoChunkSize: isLowHeight ? 6 : 8,
                promoCols: 'grid-cols-2',
                pcChunkSize: isLowHeight ? 15 : 20,
                pcCols: 'grid-cols-5',
                kantinChunkSize: isLowHeight ? 6 : 8,
                kantinCols: 'grid-cols-2'
            };
        } else if (isXl) {
            return {
                promoChunkSize: compactChunk,
                promoCols: 'grid-cols-1',
                pcChunkSize: 16,
                pcCols: 'grid-cols-4',
                kantinChunkSize: compactChunk,
                kantinCols: 'grid-cols-1'
            };
        } else if (isLg) {
            return {
                promoChunkSize: compactChunk,
                promoCols: 'grid-cols-1',
                pcChunkSize: 12,
                pcCols: 'grid-cols-3',
                kantinChunkSize: compactChunk,
                kantinCols: 'grid-cols-1'
            };
        } else {
            return {
                promoChunkSize: compactChunk,
                promoCols: 'grid-cols-1',
                pcChunkSize: 8,
                pcCols: 'grid-cols-2',
                kantinChunkSize: compactChunk,
                kantinCols: 'grid-cols-1'
            };
        }
    }


    destroy() {
        if (this.clockInterval) { clearInterval(this.clockInterval); this.clockInterval = null; }
        if (this.pollInterval) { clearInterval(this.pollInterval); this.pollInterval = null; }
        if (this.promoTimer) { clearInterval(this.promoTimer); this.promoTimer = null; }
        if (this.resizeHandler) { window.removeEventListener('resize', this.resizeHandler); this.resizeHandler = null; }
    }

    updateClock() {
        const now = new Date();

        // Format jam: HH:MM:SS
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');

        const tzAbbr = (this.data && this.data.settings && this.data.settings.timezone_abbr) || 'WIB';
        const clockEl = document.getElementById('current-clock');
        if (clockEl) {
            clockEl.innerText = `${hours}:${minutes}:${seconds} ${tzAbbr}`;
        }

        // Format Tanggal Indonesia: HARI, TGL BULAN THN
        const days = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
        const months = [
            'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
            'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
        ];

        const dayName = days[now.getDay()];
        const date = now.getDate();
        const monthName = months[now.getMonth()];
        const year = now.getFullYear();

        const dateEl = document.getElementById('current-date');
        if (dateEl) {
            dateEl.innerText = `${dayName}, ${date} ${monthName} ${year}`;
        }
    }

    async fetchData() {
        try {
            const res = await fetch('/api/v1/public/tv/data');
            const result = await res.json();

            if (result.success) {
                this.data = result.data;
                this.buildAllPlaylists();
                this.renderAll();
            }
        } catch (e) {
            console.error('Error fetching TV Static data:', e);
        }
    }

    buildAllPlaylists() {
        if (!this.data) return;
        const config = this.getBatchConfig();

        // 1. Build Playlist Paket Billing
        this.buildPromoPlaylist(config.promoChunkSize);

        // 2. Build Playlist PC Map
        this.buildPcPlaylist(config.pcChunkSize);

        // 3. Build Playlist Kantin Menu
        this.buildKantinPlaylist(config.kantinChunkSize);
    }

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
    }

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
    }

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

    renderAll() {
        if (!this.data) return;

        // 1. Render Header Stats & Running Text
        const occ = this.data.occupancy || {};
        const statOcc = document.getElementById('stat-occupancy');
        if (statOcc) {
            statOcc.innerText = `${occ.pc_kosong ?? '-'} / ${occ.total_pc ?? '-'}`;
        }
        const statOccSm = document.getElementById('stat-occupancy-sm');
        if (statOccSm) {
            statOccSm.innerText = `${occ.pc_kosong ?? '-'} / ${occ.total_pc ?? '-'}`;
        }
        const statUtil = document.getElementById('stat-utilization');
        if (statUtil) {
            statUtil.innerText = `${occ.utilisasi ?? 0}%`;
        }

        if (this.data.settings) {
            const wName = this.data.settings.warnet_title || 'TMBilling';
            const titleEl = document.getElementById('warnet-title');
            if (titleEl) titleEl.innerText = wName;
            const logoEl = document.getElementById('warnet-logo');
            if (logoEl) logoEl.innerText = this.getInitials(wName);

            const runningTextEl = document.getElementById('tv-running-text');
            if (runningTextEl) {
                const text = this.data.settings.running_text || 'Selamat datang di TMBilling! Nikmati koneksi internet ultra cepat, hardware gaming premium, dan kenyamanan terbaik.';
                runningTextEl.innerText = text;
            }
        }

        // Total PC & Promo badges
        const totalPcBadge = document.getElementById('total-pc-badge');
        if (totalPcBadge) {
            totalPcBadge.innerText = `${(this.data.pc_list || []).length} PC`;
        }
        const promoCountBadge = document.getElementById('promo-count-badge');
        if (promoCountBadge) {
            promoCountBadge.innerText = `${(this.data.promos || []).length} Paket`;
        }
        const kantinCountBadge = document.getElementById('kantin-count-badge');
        if (kantinCountBadge) {
            kantinCountBadge.innerText = `${(this.data.menu_items || []).length} Menu`;
        }

        // 2. Render Komponen dengan Independent Cycling
        this.handlePromoCycling();
        this.handlePcCycling();
        this.handleKantinCycling();
    }

    // ==========================================
    // 🏷️ PAKET BILLING (Independent Cycling)
    // ==========================================
    handlePromoCycling() {
        const pageBadge = document.getElementById('promo-page-badge');
        const isCyclingNeeded = this.promoPlaylist.length > 1;

        if (!isCyclingNeeded) {
            // Statis Total: Hentikan timer jika ada, sembunyikan badge paginasi
            if (this.promoTimer) {
                clearInterval(this.promoTimer);
                this.promoTimer = null;
            }
            if (pageBadge) pageBadge.classList.add('hidden');
            this.renderPromoPage(0);
        } else {
            // Auto-Cycling: Tampilkan badge paginasi dan jalankan timer 7 detik jika belum jalan
            if (pageBadge) pageBadge.classList.remove('hidden');
            this.renderPromoPage(this.currentPromoIndex);

            if (!this.promoTimer) {
                this.promoTimer = setInterval(() => {
                    this.currentPromoIndex = (this.currentPromoIndex + 1) % this.promoPlaylist.length;
                    this.renderPromoPage(this.currentPromoIndex, true);
                }, 7000);
            }
        }
    }

}
