(function () {
    window.__TM_TVParts = window.__TM_TVParts || {};
    window.__TM_TVParts.core = {
    async init() {
        this.updateClock();
        this.clockInterval = setInterval(() => this.updateClock(), 1000);

        // Initial fetch
        await this.fetchData();

        // Start polling background data (hormat jika tab hidden)
        this.pollInterval = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            this.fetchData();
        }, 10000);

        // Start carousel rotation
        this.startCarousel();

    },
    destroy() {
        if (this.clockInterval) { clearInterval(this.clockInterval); this.clockInterval = null; }
        if (this.pollInterval) { clearInterval(this.pollInterval); this.pollInterval = null; }
        if (this.slideInterval) { clearInterval(this.slideInterval); this.slideInterval = null; }
        if (this.progressInterval) { clearInterval(this.progressInterval); this.progressInterval = null; }
    },
    updateClock() {
        const now = new Date();

        // Format clock: HH:MM:SS
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');

        const tzAbbr = (this.data && this.data.settings && this.data.settings.timezone_abbr) || 'WIB';
        document.getElementById('current-clock').innerText = `${hours}:${minutes}:${seconds} ${tzAbbr}`;

        // Format Date Indonesian: HARI, TGL BULAN THN
        const days = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
        const months = [
            'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
            'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
        ];

        const dayName = days[now.getDay()];
        const date = now.getDate();
        const monthName = months[now.getMonth()];
        const year = now.getFullYear();

        document.getElementById('current-date').innerText = `${dayName}, ${date} ${monthName} ${year}`;
    },
    async fetchData() {
        try {
            const res = await fetch('/api/v1/public/tv/data');
            const result = await res.json();

            if (result.success) {
                this.data = result.data;
                this.renderAll();
            }
        } catch (e) {
            console.error('Error fetching TV Signage data:', e);
        }
    },
    getInitials(name) {
        if (!name) return 'TM';
        const words = name.trim().split(/\s+/);
        if (words.length >= 2) {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }
    };
})();
