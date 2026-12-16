// app/static/js/kasir/modules/screenshot/screenshot_format.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    _formatScreenshotTime(rawTime, mtime, displayTime) {
        if (displayTime) {
            return {
                display: displayTime,
                full: rawTime || displayTime
            };
        }
        if (!rawTime || rawTime === 'N/A' || rawTime === '-') {
            return {
                display: '—',
                full: 'Belum ada tangkapan layar'
            };
        }
        const parts = String(rawTime).trim().split(/\s+/);
        if (parts.length >= 2) {
            const datePart = parts[0];
            const timePart = parts[1];
            const tzPart = parts.slice(2).join(' ') || '';
            const sub = datePart.split('/');
            if (sub.length === 3) {
                const [d, m, y] = sub;
                const now = new Date();
                const isToday = parseInt(d, 10) === now.getDate() &&
                                parseInt(m, 10) === (now.getMonth() + 1) &&
                                parseInt(y, 10) === now.getFullYear();

                const display = isToday
                    ? `${timePart}${tzPart ? ' ' + tzPart : ''}`
                    : `${d}/${m} ${timePart.slice(0, 5)}${tzPart ? ' ' + tzPart : ''}`;

                return {
                    display,
                    full: rawTime
                };
            }
        }
        return {
            display: rawTime,
            full: rawTime
        };
    },
    });
})();
