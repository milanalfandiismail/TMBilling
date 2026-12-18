// app/static/js/kasir/modules/screenshot/screenshot_load.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    async load(isSilent = false) {
        // Screenshot baru muncul tiap beberapa detik; lewati tick silent yang terlalu rapat.
        const nowTs = Date.now();
        if (isSilent && this._lastFetchTs && nowTs - this._lastFetchTs < 2000) return;
        this._lastFetchTs = nowTs;

        if (this._isFetching) return;
        this._isFetching = true;

        const container = document.getElementById('screenshot-grid');
        if (!isSilent && (!this.cachedData || !this.cachedData.length) && container && window.Skeleton && typeof Skeleton.screenshotCards === 'function') {
            container.innerHTML = Skeleton.screenshotCards(16);
        }

        try {
            const needGroups = !isSilent || !this._groupsCache || this._groupsCache.length === 0;
            const [data, grupResponse] = await Promise.all([
                API.request('/api/v1/kasir/monitor/screenshot/all'),
                needGroups && API.grup ? API.grup.list() : Promise.resolve(null)
            ]);

            if (data && data.success && Array.isArray(data.data)) {
                const newData = data.data;
                const oldData = this.cachedData || [];

                // 1. Ekstrak & urutkan grup dari endpoint API grup atau fallback dari data PC
                const rawGroups = grupResponse ? ((grupResponse.grup || grupResponse.grup_list) || []) : this._groupsCache;
                let groups = [...rawGroups].sort((a, b) => Number(a.id) - Number(b.id));

                if (groups.length === 0) {
                    const fallbackMap = new Map();
                    newData.forEach(p => {
                        const gId = Number(p.pc_grup_id || 0);
                        const gName = p.pc_grup_nama || 'DEFAULT';
                        if (gId && !fallbackMap.has(gId)) {
                            fallbackMap.set(gId, { id: gId, nama: gName, warna: '#3B82F6' });
                        }
                    });
                    groups = [...fallbackMap.values()].sort((a, b) => a.id - b.id);
                }
                this.groups = groups;
                if (groups.length > 0) this._groupsCache = groups;

                // 2. Set grup aktif default jika belum ada atau grup yang aktif terhapus
                if (!this.currentGrupId || !groups.some(g => Number(g.id) === Number(this.currentGrupId))) {
                    this.currentGrupId = groups.length > 0 ? Number(groups[0].id) : null;
                }

                // 3. Cek fingerprint data untuk delta polling / re-render
                const newFingerprint = JSON.stringify({
                    grupId: this.currentGrupId,
                    groups: groups.map(g => ({ id: g.id, nama: g.nama })),
                    pcs: newData.map(p => ({ id: p.pc_id, time: p.screenshot_time, url: p.screenshot_url, grup: p.pc_grup_id }))
                });

                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }

                const isStructureChanged = !this._lastFingerprint || oldData.length !== newData.length ||
                    newData.some((p, i) => !oldData[i] || oldData[i].pc_id !== p.pc_id);

                this._lastFingerprint = newFingerprint;
                this.cachedData = newData;

                this.renderGroupTabs();

                if (isStructureChanged || !isSilent || !oldData.length) {
                    this.renderGrid();
                } else {
                    // Delta check: perbarui hanya kartu PC yang gambar/waktunya berubah
                    this.syncDelta(newData, oldData);
                }
            } else if (!isSilent) {
                Toast.show("Gagal memuat screenshot", "error");
            }
        } catch (error) {
            if (!isSilent) {
                console.error("Error loading screenshots:", error);
                Toast.show("Terjadi kesalahan jaringan", "error");
            }
        } finally {
            this._isFetching = false;
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'screenshot') return;
        return this.load(true);
    },
    });
})();
