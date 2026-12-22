(function () {
    const SCREENSHOT_POLL_MS = 1000;
    function statusMtimeMs(data) {
        if (!data) return 0;
        if (typeof data.mtime_ms === 'number') return data.mtime_ms;
        return typeof data.mtime === 'number' ? data.mtime * 1000 : 0;
    }
    function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
    function denganBatas(promise, ms) {
        let timer;
        const batas = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Batas waktu habis')), Math.max(0, ms)); });
        return Promise.race([promise, batas]).finally(() => clearTimeout(timer));
    }
    function preloadScreenshot(url, maxMs = 5000) {
        const batas = Math.max(0, Math.min(maxMs, 5000));
        if (batas <= 0) return Promise.reject(new Error('Batas waktu habis'));
        return new Promise((resolve, reject) => {
            const img = new Image();
            let settled = false;
            const timer = setTimeout(() => finish(new Error('Preload screenshot timeout')), batas);
            function finish(err) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (err) reject(err); else resolve();
            }
            img.onload = () => finish(null); img.onerror = () => finish(new Error('Gagal memuat screenshot'));
            img.src = url;
            if (img.decode) img.decode().then(() => finish(null)).catch(() => {});
        });
    }
    window.__TM_ModalScreenshotUtils = {
        SCREENSHOT_POLL_MS, statusMtimeMs, wait, denganBatas, preloadScreenshot
    };
})();
