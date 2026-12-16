(function () {
    window.__TM_TVStaticParts = window.__TM_TVStaticParts || {};
    window.__TM_TVStaticParts.lifecycle = {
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
    },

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
    },

    destroy() {
        if (this.clockInterval) { clearInterval(this.clockInterval); this.clockInterval = null; }
        if (this.pollInterval) { clearInterval(this.pollInterval); this.pollInterval = null; }
        if (this.promoTimer) { clearInterval(this.promoTimer); this.promoTimer = null; }
        if (this.resizeHandler) { window.removeEventListener('resize', this.resizeHandler); this.resizeHandler = null; }
    },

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
    },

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
    };
})();
