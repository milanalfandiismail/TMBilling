(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    ns.fetchScreenshotStatus = async function (pcId) {
        try {
            const statusData = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
            if (statusData && statusData.success && statusData.screenshot_url && this.currentPcId === pcId) {
                const timeSpan = document.getElementById('screenshot-time');
                const img = document.getElementById('screenshot-img');
                const placeholder = document.getElementById('screenshot-placeholder');
                const hint = document.getElementById('screenshot-fullscreen-hint');

                if (timeSpan && statusData.screenshot_time) {
                    timeSpan.innerText = statusData.screenshot_time;
                }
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
        const isStillOpen = () => this.currentPcId !== null && String(this.currentPcId) === String(pcId) && !!document.getElementById('pc-detail-modal-card');
        if (!isStillOpen()) return;
        const btn = document.getElementById(`btn-screenshot-${pcId}`);
        const text = document.getElementById(`text-screenshot-${pcId}`);
        if (!btn) return;

        btn.disabled = true;
        btn.classList.add('opacity-40', 'cursor-not-allowed');
        const oldText = text ? text.innerText : 'Ambil Gambar';
        if (text) text.innerText = 'MEMINTA...';

        try {
            // Ambil mtime awal sebelum trigger screenshot dikirim
            let initialMtime = 0;
            try {
                const initRes = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
                if (!isStillOpen()) return;
                if (initRes && initRes.success && initRes.mtime) {
                    initialMtime = initRes.mtime;
                }
            } catch (e) {
                // Abaikan error initial check
            }
            if (!isStillOpen()) return;

            const result = await API.request(`/api/v1/kasir/monitor/screenshot/trigger/${pcId}`, {
                method: 'POST'
            });
            if (!isStillOpen()) return;
            if (!result.success) {
                throw new Error(result.error || 'Gagal memicu screenshot');
            }

            Toast.success('Permintaan screenshot dikirim ke PC!');
            if (text) text.innerText = 'MENUNGGU...';

            if (this._screenshotTimer) {
                clearInterval(this._screenshotTimer);
                this._screenshotTimer = null;
            }

            let attempts = 0;
            const maxAttempts = 15; // 15 attempts * 2 seconds = 30 seconds total timeout
            this._screenshotTimer = setInterval(async () => {
                if (!isStillOpen()) {
                    if (this._screenshotTimer) {
                        clearInterval(this._screenshotTimer);
                        this._screenshotTimer = null;
                    }
                    return;
                }
                attempts++;
                try {
                    const statusData = await API.request(`/api/v1/kasir/monitor/screenshot/status/${pcId}`);
                    if (!isStillOpen()) {
                        if (this._screenshotTimer) {
                            clearInterval(this._screenshotTimer);
                            this._screenshotTimer = null;
                        }
                        return;
                    }
                    if (statusData.success && statusData.screenshot_url) {
                        const timeSpan = document.getElementById('screenshot-time');
                        const img = document.getElementById('screenshot-img');
                        const placeholder = document.getElementById('screenshot-placeholder');
                        const hint = document.getElementById('screenshot-fullscreen-hint');

                        const currentMtime = statusData.mtime || 0;
                        const isUpdated = initialMtime > 0 ? (currentMtime > initialMtime) : (currentMtime > 0);

                        if (isUpdated) {
                            if (this._screenshotTimer) {
                                clearInterval(this._screenshotTimer);
                                this._screenshotTimer = null;
                            }
                            if (timeSpan && statusData.screenshot_time) {
                                timeSpan.innerText = statusData.screenshot_time;
                            }
                            if (img) {
                                const resolvedUrl = window.API ? API.resolveMediaUrl(statusData.screenshot_url) : statusData.screenshot_url;
                                img.src = resolvedUrl + '?t=' + Date.now();
                                img.classList.remove('hidden');
                            }
                            if (placeholder) placeholder.classList.add('hidden');
                            if (hint) hint.classList.remove('hidden');

                            Toast.success('Tangkapan layar berhasil diperbarui!');
                            btn.disabled = false;
                            btn.classList.remove('opacity-40', 'cursor-not-allowed');
                            if (text) text.innerText = oldText;
                            return;
                        }
                    }
                } catch (err) {
                    console.error('[DashboardDetailModal] Error polling screenshot:', err);
                }

                if (!isStillOpen()) {
                    if (this._screenshotTimer) {
                        clearInterval(this._screenshotTimer);
                        this._screenshotTimer = null;
                    }
                    return;
                }

                if (attempts >= maxAttempts) {
                    if (this._screenshotTimer) {
                        clearInterval(this._screenshotTimer);
                        this._screenshotTimer = null;
                    }
                    Toast.error('Batas waktu habis: PC klien tidak merespon permintaan screenshot.');
                    btn.disabled = false;
                    btn.classList.remove('opacity-40', 'cursor-not-allowed');
                    if (text) text.innerText = oldText;
                }
            }, 2000);

        } catch (err) {
            console.error('[DashboardDetailModal] Screenshot error:', err);
            if (!isStillOpen()) return;
            Toast.error(err.message || 'Gagal memicu screenshot');
            btn.disabled = false;
            btn.classList.remove('opacity-40', 'cursor-not-allowed');
            if (text) text.innerText = oldText;
        }
    };
})();
