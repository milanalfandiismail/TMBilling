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
}

Object.assign(
    TVStaticSignage.prototype,
    (window.__TM_TVStaticParts || {}).lifecycle,
    (window.__TM_TVStaticParts || {}).playlists,
    (window.__TM_TVStaticParts || {}).cycle
);
