// app/static/js/public/tv.js

class TVSignage {
    constructor() {
        this.data = null;
        this.currentSlideIndex = 0;
        this.activeSlides = [];
        this.slideInterval = null;
        this.progressInterval = null;
        this.slideDuration = 15000; // default 15s
        this.slideStartTime = 0;
        this.clockInterval = null;
        this.pollInterval = null;

        this.init();
    }
}

Object.assign(
    TVSignage.prototype,
    (window.__TM_TVParts || {}).core,
    (window.__TM_TVParts || {}).render,
    (window.__TM_TVParts || {}).pcGrid,
    (window.__TM_TVParts || {}).promos,
    (window.__TM_TVParts || {}).carousel
);

// Instantiate TV Signage display when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.tvSignage = new TVSignage();
});
