/**
 * VNC Client - Touch gestures: setup and state orchestration
 */
if (typeof VNCSession !== 'undefined') {
    Object.assign(VNCSession.prototype, {
    setupCanvasTouchEmulation() {
        const container = this.options.vncContainer;
        const screen = this.options.screenContainer;
        if (!container || !screen) return;

        if (container.dataset.unifiedTouchAttached) return;
        container.dataset.unifiedTouchAttached = 'true';

        const state = {
            screen,
            touchStartX: 0,
            touchStartY: 0,
            touchStartTime: 0,
            lastScrollTouchY: 0,
            isScrolling: false,
            longPressTimer: null,
            isLongPress: false,
            isDragging: false,
            lastTapTime: 0,
            lastTapX: 0,
            lastTapY: 0,
            touchStartDist: 0,
            startZoom: 1.0,
            startPanX: 0,
            startPanY: 0,
            startMidX: 0,
            startMidY: 0
        };

        const handlers = window.__TMVncGesturesTouch || {};
        container.addEventListener('touchstart', (e) => handlers.onTouchStart(this, state, e), { capture: true, passive: false });
        container.addEventListener('touchmove', (e) => handlers.onTouchMove(this, state, e), { capture: true, passive: false });
        container.addEventListener('touchend', (e) => handlers.onTouchEnd(this, state, e), { capture: true, passive: false });
    },
    });
}
