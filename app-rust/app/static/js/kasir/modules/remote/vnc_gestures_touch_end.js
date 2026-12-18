/**
 * VNC Client - Touch gestures: touchend handler
 */
(function () {
    const ns = window.__TMVncGesturesTouch = window.__TMVncGesturesTouch || {};
    Object.assign(ns, {
        onTouchEnd(session, state, e) {
            if (state.longPressTimer) {
                clearTimeout(state.longPressTimer);
                state.longPressTimer = null;
            }

            if (e.touches.length < 2) {
                state.touchStartDist = 0;
            }

            if (session.isPinchZooming) {
                if (e.touches.length === 0) {
                    session.isPinchZooming = false;
                    if (session.zoomLevel <= 1.05) {
                        session.zoomLevel = 1.0;
                        session.panX = 0;
                        session.panY = 0;
                        session.applyTransform(true);
                    }
                }
                e.preventDefault();
                e.stopPropagation();
                return;
            }

            if (state.isLongPress || state.isDragging || state.isScrolling) {
                e.stopPropagation();
                e.preventDefault();
                return;
            }

            if (e.changedTouches.length === 1) {
                const touch = e.changedTouches[0];
                const now = Date.now();
                const elapsed = now - state.touchStartTime;
                const dx = touch.clientX - state.touchStartX;
                const dy = touch.clientY - state.touchStartY;
                const dist = Math.hypot(dx, dy);

                if (elapsed < 450 && dist < 15) {
                    const timeSinceLastTap = now - state.lastTapTime;
                    const distFromLastTap = Math.hypot(touch.clientX - state.lastTapX, touch.clientY - state.lastTapY);

                    if (timeSinceLastTap < 400 && distFromLastTap < 30) {
                        const targetX = state.lastTapX;
                        const targetY = state.lastTapY;
                        session.dispatchCanvasMouse('mousemove', targetX, targetY, 0, 0);
                        session.dispatchCanvasMouse('mousedown', targetX, targetY, 0, 1, 2);
                        setTimeout(() => {
                            session.dispatchCanvasMouse('mouseup', targetX, targetY, 0, 0, 2);
                        }, 30);

                        if (navigator.vibrate) {
                            try { navigator.vibrate([25, 35, 25]); } catch (err) { }
                        }
                        state.lastTapTime = 0;
                        state.lastTapX = 0;
                        state.lastTapY = 0;
                    } else {
                        state.lastTapTime = now;
                        state.lastTapX = touch.clientX;
                        state.lastTapY = touch.clientY;

                        session.dispatchCanvasMouse('mousemove', touch.clientX, touch.clientY, 0, 0);
                        session.dispatchCanvasMouse('mousedown', touch.clientX, touch.clientY, 0, 1, 1);
                        setTimeout(() => {
                            session.dispatchCanvasMouse('mouseup', touch.clientX, touch.clientY, 0, 0, 1);
                        }, 30);
                    }
                    e.preventDefault();
                }
                e.stopPropagation();
            }
        }
    });
})();
