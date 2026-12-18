/**
 * VNC Client - Touch gestures: touchstart/touchmove handlers
 */
(function () {
    const ns = window.__TMVncGesturesTouch = window.__TMVncGesturesTouch || {};
    Object.assign(ns, {
        onTouchStart(session, state, e) {
            const canvas = state.screen.querySelector('canvas');
            if (!canvas) return;

            if (e.touches.length >= 2) {
                if (state.longPressTimer) clearTimeout(state.longPressTimer);
                session.isPinchZooming = true;
                state.touchStartDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                state.startZoom = session.zoomLevel;
                state.startPanX = session.panX;
                state.startPanY = session.panY;
                state.startMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                state.startMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;

                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (e.touches.length === 1) {
                session.isPinchZooming = false;
                state.isLongPress = false;
                state.isDragging = false;
                state.isScrolling = false;

                const touch = e.touches[0];
                state.touchStartX = touch.clientX;
                state.touchStartY = touch.clientY;
                state.lastScrollTouchY = touch.clientY;
                state.touchStartTime = Date.now();
                state.startPanX = session.panX;
                state.startPanY = session.panY;

                session.dispatchCanvasMouse('mousemove', touch.clientX, touch.clientY, 0, 0);

                if (state.longPressTimer) clearTimeout(state.longPressTimer);
                state.longPressTimer = setTimeout(() => {
                    state.isLongPress = true;
                    session.dispatchCanvasMouse('mousemove', touch.clientX, touch.clientY, 0, 0);
                    session.dispatchCanvasMouse('mousedown', touch.clientX, touch.clientY, 2, 2);
                    setTimeout(() => {
                        session.dispatchCanvasMouse('mouseup', touch.clientX, touch.clientY, 2, 0);
                    }, 50);

                    if (navigator.vibrate) {
                        try { navigator.vibrate(50); } catch (err) { }
                    }
                    Toast.info('Klik Kanan (Right-Click)');
                }, 500);

                e.stopPropagation();
            }
        },

        onTouchMove(session, state, e) {
            if (e.touches.length >= 2) {
                if (state.longPressTimer) clearTimeout(state.longPressTimer);
                session.isPinchZooming = true;
                e.preventDefault();
                e.stopPropagation();

                if (state.touchStartDist > 0) {
                    const currentDist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    const currentMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                    const currentMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;

                    const scaleFactor = currentDist / state.touchStartDist;
                    let targetZoom = Math.max(1.0, Math.min(4.0, state.startZoom * scaleFactor));
                    session.zoomLevel = targetZoom;

                    if (session.zoomLevel > 1.0) {
                        session.panX = state.startPanX + (currentMidX - state.startMidX);
                        session.panY = state.startPanY + (currentMidY - state.startMidY);
                    } else {
                        session.panX = 0;
                        session.panY = 0;
                    }
                    session.applyTransform(false);
                }
                return;
            }

            if (e.touches.length === 1) {
                if (session.isPinchZooming) return;
                const touch = e.touches[0];
                const dx = touch.clientX - state.touchStartX;
                const dy = touch.clientY - state.touchStartY;
                const dist = Math.hypot(dx, dy);

                if (dist > 12) {
                    if (state.longPressTimer) {
                        clearTimeout(state.longPressTimer);
                        state.longPressTimer = null;
                    }
                    state.isDragging = true;

                    // 1-finger vertical sweep gesture for mouse wheel scroll (berlaku di semua zoom level)
                    const scrollDy = touch.clientY - state.lastScrollTouchY;
                    if (Math.abs(scrollDy) >= 15) {
                        state.isScrolling = true;
                        // Jari sapu ke atas (scrollDy < 0) -> scroll halaman ke bawah (deltaY > 0)
                        // Jari sapu ke bawah (scrollDy > 0) -> scroll halaman ke atas (deltaY < 0)
                        const deltaY = scrollDy < 0 ? 100 : -100;
                        session.dispatchCanvasWheel(touch.clientX, touch.clientY, deltaY);
                        state.lastScrollTouchY = touch.clientY;
                    }

                    e.preventDefault();
                }
                e.stopPropagation();
            }
        }
    });
})();
