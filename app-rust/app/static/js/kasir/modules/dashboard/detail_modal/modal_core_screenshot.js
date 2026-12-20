(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};

    function statusMtimeMs(data) {
        if (!data) return 0;
        if (typeof data.mtime_ms === 'number') return data.mtime_ms;
        if (typeof data.mtime === 'number') return data.mtime * 1000;
        return 0;
    }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function preloadScreenshot(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            let settled = false;
            const timer = setTimeout(() => finish(new Error('Preload screenshot timeout')), 5000);
            function finish(err) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (err) reject(err);
                else resolve();
            }
            img.onload = () => finish(null);
            img.onerror = () => finish(new Error('Gagal memuat screenshot'));
            img.src = url;
            if (img.decode) {
                img.decode().then(() => finish(null)).catch(() => {});
            }
        });
    }

    ns.clearScreenshotTimers = function () {
        if (this._screenshotTimer) {
            clearInterval(this._screenshotTimer);
            this._screenshotTimer = null;
        }
        if (this._screenshotWaitTimer) {
            clearTimeout(this._screenshotWaitTimer);
            this._screenshotWaitTimer = null;
        }
    };

    ns.updateScreenshotButton = function (pcId, phase) {
        const btn = document.getElementById(`btn-screenshot-${pcId}`);
        if (!btn) return;
        const text = document.getElementById(`text-screenshot-${pcId}`);
        const offline = btn.dataset.screenshotOnline === '0';
        const pending = phase === 'meminta' || phase === 'menunggu';
        const locked = offline || pending;
        btn.disabled = locked;
        btn.classList.toggle('opacity-40', locked);
        btn.classList.toggle('cursor-not-allowed', locked);
        if (text) {
            text.innerText = pending
                ? (phase === 'meminta' ? 'MEMINTA...' : 'MENUNGGU...')
                : 'Ambil Gambar';
        }
    };

    ns.setScreenshotPending = function (pcId, phase, token) {
        if (this.currentPcId === null || String(this.currentPcId) !== String(pcId)) return;
        if (this._screenshotToken && this._screenshotToken !== token) return;
        this._screenshotPending = { pcId: Number(pcId), phase, token };
        this.updateScreenshotButton(pcId, phase);
    };

    ns.clearScreenshotPending = function (token) {
        const pending = this._screenshotPending;
        if (!pending || pending.token !== token) return;
        this._screenshotPending = null;
        this.clearScreenshotTimers();
        this.updateScreenshotButton(pending.pcId, null);
    };

    ns.fetchScreenshotStatus = async function (pcId) {
        try {
            const statusData = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
            if (statusData && statusData.success && statusData.screenshot_url && this.currentPcId === pcId) {
                const timeSpan = document.getElementById('screenshot-time');
                const img = document.getElementById('screenshot-img');
                const placeholder = document.getElementById('screenshot-placeholder');
                const hint = document.getElementById('screenshot-fullscreen-hint');
                if (timeSpan && statusData.screenshot_time) timeSpan.innerText = statusData.screenshot_time;
                if (img) {
                    const resolvedUrl = window.API ? API.resolveMediaUrl(statusData.screenshot_url) : statusData.screenshot_url;
                    img.src = resolvedUrl + '?t=' + Date.now();
                    img.classList.remove('hidden');
                }
                if (placeholder) placeholder.classList.add('hidden');
                if (hint) hint.classList.remove('hidden');
                this.lastScreenshotTime = statusData.screenshot_time;
                this.lastScreenshotUrl = statusData.screenshot_url;
            }
        } catch (e) {
            console.warn('[DashboardDetailModal] Gagal memuat status screenshot:', e);
        }
    };

    ns.takeScreenshot = async function (pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const isStillOpen = () => this.currentPcId !== null
            && String(this.currentPcId) === String(pcId)
            && !!document.getElementById('pc-detail-modal-card');
        if (!isStillOpen()) return;
        if (this._screenshotPending && String(this._screenshotPending.pcId) === String(pcId)) return;
        if (!document.getElementById(`btn-screenshot-${pcId}`)) return;

        this.clearScreenshotTimers();
        const token = this._screenshotToken = (this._screenshotToken || 0) + 1;
        const isCurrent = () => isStillOpen()
            && this._screenshotPending
            && this._screenshotPending.token === token;
        this.setScreenshotPending(pcId, 'meminta', token);

        try {
            let initRes;
            try {
                initRes = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
            } catch (e) {
                initRes = null;
            }
            if (!isCurrent()) return;
            if (!initRes || initRes.success !== true) {
                Toast.error('Gagal memeriksa status awal screenshot');
                this.clearScreenshotPending(token);
                return;
            }
            const initialMtimeMs = statusMtimeMs(initRes);

            const result = await API.request(`/api/v1/kasir/monitor/screenshot/trigger/${pcId}`, {
                method: 'POST'
            });
            if (!isCurrent()) return;
            if (!result.success) throw new Error(result.error || 'Gagal memicu screenshot');

            Toast.success('Permintaan screenshot dikirim ke PC!');
            this.setScreenshotPending(pcId, 'menunggu', token);

            const maxAttempts = 5;
            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                await wait(2000);
                if (!isCurrent()) return;
                try {
                    const statusData = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
                    if (!isCurrent()) return;
                    if (statusData && statusData.success === true && statusData.screenshot_url
                        && statusMtimeMs(statusData) > initialMtimeMs) {
                        const resolvedUrl = window.API ? API.resolveMediaUrl(statusData.screenshot_url) : statusData.screenshot_url;
                        const freshUrl = resolvedUrl + '?t=' + Date.now();
                        await preloadScreenshot(freshUrl);
                        if (!isCurrent()) return;

                        const timeSpan = document.getElementById('screenshot-time');
                        const img = document.getElementById('screenshot-img');
                        const placeholder = document.getElementById('screenshot-placeholder');
                        const hint = document.getElementById('screenshot-fullscreen-hint');
                        if (timeSpan && statusData.screenshot_time) timeSpan.innerText = statusData.screenshot_time;
                        if (img) {
                            img.src = freshUrl;
                            img.classList.remove('hidden');
                        }
                        if (placeholder) placeholder.classList.add('hidden');
                        if (hint) hint.classList.remove('hidden');
                        this.lastScreenshotTime = statusData.screenshot_time;
                        this.lastScreenshotUrl = statusData.screenshot_url;
                        Toast.success('Tangkapan layar berhasil diperbarui!');
                        this.clearScreenshotPending(token);
                        return;
                    }
                } catch (err) {
                    console.error('[DashboardDetailModal] Error polling screenshot:', err);
                }
            }

            if (!isCurrent()) return;
            Toast.error('Batas waktu habis: PC klien tidak merespon permintaan screenshot.');
            this.clearScreenshotPending(token);
        } catch (err) {
            console.error('[DashboardDetailModal] Screenshot error:', err);
            if (!isCurrent()) return;
            Toast.error(err.message || 'Gagal memicu screenshot');
            this.clearScreenshotPending(token);
        }
    };
})();
