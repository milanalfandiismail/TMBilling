/**
 * VNC Client - Touch gestures: canvas mouse/wheel emulation & pan/zoom transforms
 */
if (typeof VNCSession !== 'undefined') {
    Object.assign(VNCSession.prototype, {
    dispatchCanvasMouse(type, clientX, clientY, button = 0, buttons = 0, detail = 1) {
        const screen = this.options.screenContainer;
        if (!screen) return;
        const canvas = screen.querySelector('canvas');
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const relX = (clientX - rect.left) / rect.width;
        const relY = (clientY - rect.top) / rect.height;

        const clampedRelX = Math.max(0, Math.min(1, relX));
        const clampedRelY = Math.max(0, Math.min(1, relY));

        const baseW = canvas.offsetWidth || (rect.width / (this.zoomLevel || 1.0));
        const baseH = canvas.offsetHeight || (rect.height / (this.zoomLevel || 1.0));

        const syntheticClientX = rect.left + (clampedRelX * baseW);
        const syntheticClientY = rect.top + (clampedRelY * baseH);

        const ev = new MouseEvent(type, {
            clientX: syntheticClientX,
            clientY: syntheticClientY,
            button: button,
            buttons: buttons,
            detail: detail,
            bubbles: true,
            cancelable: true,
            view: window
        });
        canvas.dispatchEvent(ev);
    },

    dispatchCanvasWheel(clientX, clientY, deltaY) {
        const screen = this.options.screenContainer;
        if (!screen) return;
        const canvas = screen.querySelector('canvas');
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const relX = (clientX - rect.left) / rect.width;
        const relY = (clientY - rect.top) / rect.height;

        const clampedRelX = Math.max(0, Math.min(1, relX));
        const clampedRelY = Math.max(0, Math.min(1, relY));

        const baseW = canvas.offsetWidth || (rect.width / (this.zoomLevel || 1.0));
        const baseH = canvas.offsetHeight || (rect.height / (this.zoomLevel || 1.0));

        const syntheticClientX = rect.left + (clampedRelX * baseW);
        const syntheticClientY = rect.top + (clampedRelY * baseH);

        const ev = new WheelEvent('wheel', {
            clientX: syntheticClientX,
            clientY: syntheticClientY,
            deltaY: deltaY,
            deltaMode: 0,
            bubbles: true,
            cancelable: true,
            view: window
        });
        canvas.dispatchEvent(ev);
    },
    getPanBounds(zoom) {
        const container = this.options.vncContainer;
        const screen = this.options.screenContainer;
        if (!container || !screen) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        const canvas = screen.querySelector('canvas');
        if (!canvas) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };

        const baseW = canvas.offsetWidth || container.clientWidth;
        const baseH = canvas.offsetHeight || container.clientHeight;
        const contW = container.clientWidth;
        const contH = container.clientHeight;

        const scaledW = baseW * zoom;
        const scaledH = baseH * zoom;

        const maxPanX = Math.max(0, (scaledW - contW) / 2);
        const maxPanY = Math.max(0, (scaledH - contH) / 2);

        return { minX: -maxPanX, maxX: maxPanX, minY: -maxPanY, maxY: maxPanY };
    },

    applyTransform(animate = false) {
        const screen = this.options.screenContainer;
        if (!screen) return;
        const canvas = screen.querySelector('canvas');
        if (!canvas) return;

        if (this.zoomLevel <= 1.0) {
            this.zoomLevel = 1.0;
            this.panX = 0;
            this.panY = 0;
        } else {
            const bounds = this.getPanBounds(this.zoomLevel);
            this.panX = Math.max(bounds.minX, Math.min(bounds.maxX, this.panX));
            this.panY = Math.max(bounds.minY, Math.min(bounds.maxY, this.panY));
        }

        if (animate) {
            canvas.style.transition = 'transform 0.2s cubic-bezier(0.25, 1, 0.5, 1)';
        } else {
            canvas.style.transition = 'none';
        }

        canvas.style.transformOrigin = 'center center';
        canvas.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`;
    },
    });
}
