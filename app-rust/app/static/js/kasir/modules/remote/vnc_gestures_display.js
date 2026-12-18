/**
 * VNC Client - Touch gestures: mobile cursor behavior & display modes
 */
if (typeof VNCSession !== 'undefined') {
    Object.assign(VNCSession.prototype, {
    isMobileDevice() {
        const isMobileUA = /Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent);
        const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        const isFine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
        if (isFine && !isMobileUA) return false;
        return isMobileUA || isCoarse;
    },

    enforceMobileCursorBehavior() {
        const container = this.options.vncContainer;
        const screen = this.options.screenContainer;
        const canvas = screen ? screen.querySelector('canvas') : null;
        const isMobile = this.isMobileDevice();

        if (isMobile) {
            if (container) container.classList.add('vnc-mobile-mode');
            if (canvas) canvas.style.cursor = 'none';
            if (this.rfb) {
                this.rfb.showDotCursor = false;
                this.rfb._refreshCursor = function () { };
                if (this.rfb._cursor) {
                    try {
                        this.rfb._cursor.detach();
                        this.rfb._cursor.show = function () { };
                        this.rfb._cursor.change = function () { };
                        this.rfb._cursor.move = function () { };
                        if (this.rfb._cursor._canvas) {
                            this.rfb._cursor._canvas.style.display = 'none';
                        }
                    } catch (e) { }
                }
            }
        } else {
            if (container) container.classList.remove('vnc-mobile-mode');
            if (canvas) canvas.style.cursor = 'default';
            if (this.rfb) {
                this.rfb.showDotCursor = true;
            }
        }
    },

    applyDisplayMode() {
        const screen = this.options.screenContainer;
        if (this.scaleFactor) {
            if (screen) screen.className = 'w-full h-full overflow-hidden flex items-center justify-center';
            if (this.rfb) this.rfb.scaleViewport = true;
        } else {
            if (screen) screen.className = 'w-full h-full overflow-auto block scrollbar-mono';
            if (this.rfb) this.rfb.scaleViewport = false;
        }
        this.enforceMobileCursorBehavior();
        this.applyTransform(false);

        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
            if (this.rfb) {
                try { this.rfb.focus(); } catch (e) { }
            }
        }, 30);
    },

    toggleScale() {
        this.scaleFactor = !this.scaleFactor;
        this.zoomLevel = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.applyDisplayMode();
    },

    setupResizeObserver() {
        if (this.resizeObserver) this.resizeObserver.disconnect();
        const container = this.options.vncContainer;
        if (!container || typeof ResizeObserver === 'undefined') return;

        let resizeTimeout;
        this.resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                if (this.rfb && this.scaleFactor) {
                    this.rfb.scaleViewport = true;
                }
                this.applyTransform(false);
                window.dispatchEvent(new Event('resize'));
            }, 50);
        });
        this.resizeObserver.observe(container);
    },
    });
}
