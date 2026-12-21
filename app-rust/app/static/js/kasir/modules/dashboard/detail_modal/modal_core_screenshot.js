(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    const SCREENSHOT_TIMEOUT_MS = 30000;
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
    ns.clearScreenshotTimers = function () {
        clearInterval(this._screenshotTimer);
        clearTimeout(this._screenshotWaitTimer);
        clearInterval(this._screenshotCountdownTimer);
        this._screenshotTimer = this._screenshotWaitTimer = this._screenshotCountdownTimer = null;
        this._screenshotDeadline = 0;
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
        if (!text) return;
        if (pending && phase === 'menunggu' && this._screenshotDeadline > 0) {
            text.innerText = `Menunggu ${Math.max(0, Math.ceil((this._screenshotDeadline - Date.now()) / 1000))} detik`;
        } else {
            const label = phase === 'meminta' ? 'MEMINTA...' : (phase === 'menunggu' ? 'MENUNGGU...' : 'Ambil Gambar');
            text.innerText = label;
        }
    };
    ns.mulaiHitungMundur = function (pcId, token, batasMs) {
        if (this._screenshotCountdownTimer) clearInterval(this._screenshotCountdownTimer);
        this._screenshotDeadline = Date.now() + batasMs;
        this.updateScreenshotButton(pcId, 'menunggu');
        this._screenshotCountdownTimer = setInterval(() => {
            const aktif = !!this._screenshotPending && this._screenshotPending.token === token;
            if (!aktif) {
                clearInterval(this._screenshotCountdownTimer);
                this._screenshotCountdownTimer = null;
                return;
            }
            const habis = this._screenshotDeadline <= Date.now();
            this.updateScreenshotButton(pcId, 'menunggu');
            if (habis) {
                clearInterval(this._screenshotCountdownTimer);
                this._screenshotCountdownTimer = null;
            }
        }, 1000);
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
        const token = this._screenshotToken = (this._screenshotToken || 0) + 1; let deadline = Date.now() + SCREENSHOT_TIMEOUT_MS;
        const isCurrent = () => isStillOpen()
            && this._screenshotPending
            && this._screenshotPending.token === token;
        this.setScreenshotPending(pcId, 'meminta', token);
        try {
            let initRes;
            try {
                const url = `/api/v1/kasir/monitor/screenshot/status/${pcId}`;
                initRes = await denganBatas(API.request(url), deadline - Date.now());
            } catch (e) {
                initRes = null;
            }
            if (!isCurrent()) return;
            if (!initRes || initRes.success !== true) {
                const habis = Date.now() >= deadline;
                Toast.error(habis ? 'Batas waktu habis: PC klien tidak merespon permintaan screenshot.' : 'Gagal memeriksa status awal screenshot');
                this.clearScreenshotPending(token);
                return;
            }
            const initialMtimeMs = statusMtimeMs(initRes);
            const req = API.request(`/api/v1/kasir/monitor/screenshot/trigger/${pcId}`, { method: 'POST' });
            const result = await denganBatas(req, deadline - Date.now());
            if (!isCurrent()) return;
            if (!result.success) throw new Error(result.error || 'Gagal memicu screenshot');
            if (typeof result.remaining_ms === 'number') deadline = Date.now() + Math.max(0, result.remaining_ms);
            Toast.success('Permintaan screenshot dikirim ke PC!');
            this.setScreenshotPending(pcId, 'menunggu', token);
            this.mulaiHitungMundur(pcId, token, deadline - Date.now());
            while (true) {
                if (!isCurrent()) return;
                const sisa = deadline - Date.now();
                if (sisa <= 0) break;
                await wait(Math.min(SCREENSHOT_POLL_MS, sisa));
                if (!isCurrent()) return;
                try {
                    const statusData = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
                    if (!isCurrent()) return;
                    if (statusData && statusData.success === true && statusData.screenshot_url
                        && statusMtimeMs(statusData) > initialMtimeMs) {
                        const resolvedUrl = window.API ? API.resolveMediaUrl(statusData.screenshot_url) : statusData.screenshot_url;
                        const freshUrl = resolvedUrl + '?t=' + Date.now();
                        await preloadScreenshot(freshUrl, deadline - Date.now());
                        if (!isCurrent()) return;
                        if (Date.now() > deadline) break;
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
            const habis = err.message === 'Batas waktu habis' || Date.now() >= deadline;
            Toast.error(habis ? 'Batas waktu habis: PC klien tidak merespon permintaan screenshot.' : (err.message || 'Gagal memicu screenshot'));
            this.clearScreenshotPending(token);
        }
    };
})();
