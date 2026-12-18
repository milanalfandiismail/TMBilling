/**
 * Dashboard Detail Modal - Hardware Data Loader & Polling Request Sub-module
 */
(function () {
    const hw = window.DashboardModalHardware = window.DashboardModalHardware || {};

    Object.assign(hw, {
    async loadHardwareData(pcId, pcKode, isSilent = false) {
        const requestToken = Symbol('hardware-load');
        this._hwLoadToken = requestToken;
        const isStale = () => this._hwLoadToken !== requestToken || this.currentPcId === null || String(this.currentPcId) !== String(pcId);
        const contentEl = document.getElementById('modal-hw-content');
        const statusEl = document.getElementById('modal-hw-header-status');
        const refreshBtn = document.getElementById('btn-hw-refresh');

        if (!isSilent && (!this._lastHwData || this._lastHwPcId !== pcId)) {
            if (contentEl && typeof Skeleton !== 'undefined' && typeof Skeleton.hardwareDetailView === 'function') {
                contentEl.innerHTML = Skeleton.hardwareDetailView();
            }
        }

        const restoreHwBtn = () => {
            if (refreshBtn) {
                refreshBtn.disabled = false;
                refreshBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                refreshBtn.innerText = 'Segarkan Data';
            }
        };

        if (!isSilent && refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.classList.add('opacity-50', 'cursor-not-allowed');
            refreshBtn.innerText = 'Menyegarkan...';
        }

        try {
            if (!isSilent) {
                try {
                    await API.request(`/api/v1/kasir/monitor/processes/${pcId}/trigger`, { method: 'POST' });
                    if (isStale()) return;
                    await new Promise(r => setTimeout(r, 600));
                    if (isStale()) return;
                } catch (err) {
                    console.warn('[DashboardDetailModal] Gagal memicu refresh proses:', err);
                }
            }

            const res = await API.monitor.hardware(pcId);
            if (isStale()) return;

            if (res && res.success && res.data) {
                const hwData = res.data;
                const newFingerprint = JSON.stringify(hwData || {});

                if (isSilent && this._lastHwFingerprint === newFingerprint && this._lastHwPcId === pcId) {
                    return; // Data identik, skip DOM touch
                }

                this._lastHwFingerprint = newFingerprint;
                this._lastHwData = hwData;
                this._lastHwPcId = pcId;

                const structureKey = hwData ? `${hwData.hardware_mismatch}_${Boolean(hwData.hardware_baseline)}_${Boolean(hwData.hardware_current_specs)}_${JSON.stringify(hwData.hardware_baseline || null)}_${JSON.stringify(hwData.hardware_current_specs || null)}_${hwData.serial_number || ''}_${hwData.serial || ''}_${hwData.cpu_name}_${hwData.gpu_name}_${hwData.motherboard}` : 'empty';

                if (this._lastHwStructureKey === structureKey && this.updateHardwareTelemetryInPlace(pcId, pcKode, hwData)) {
                    if (statusEl) statusEl.innerHTML = this.getHwStatusBadge(hwData);
                    if (!isSilent) Toast.success('Data hardware berhasil diperbarui!');
                    return;
                }

                this._lastHwStructureKey = structureKey;
                this.renderHardwareView(pcId, pcKode, hwData);
                if (!isSilent) Toast.success('Data hardware berhasil diperbarui!');
            } else if (!isSilent) {
                throw new Error((res && res.error) || 'Gagal mengambil data hardware');
            }
        } catch (err) {
            if (isStale()) return;
            if (!isSilent) {
                console.error('[DashboardDetailModal] Load hardware error:', err);
                if (contentEl) {
                    // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                    contentEl.innerHTML = `
                        <div class="py-16 text-center text-red-400 text-xs lg:text-sm font-mono space-y-2">
                            <p class="font-bold">Gagal memuat data hardware PC ${pcKode}</p>
                            <p class="text-neutral-500 text-[11px]">${Utils.escapeHtml(err.message || 'Koneksi ke server terputus')}</p>
                            <button  data-on-click="DashboardDetailModal.loadHardwareData" data-on-click-args='${JSON.stringify([pcId, pcKode, false]).split("'").join("&#39;")}' class="mt-2 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#252525] border border-[#333] text-neutral-200 text-xs rounded-lg transition-colors font-mono">
                                Coba Lagi
                            </button>
                        </div>
                    `;
                }
                if (statusEl) {
                    statusEl.innerHTML = `<span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950/60 border border-red-800 text-red-400">ERROR</span>`;
                }
                Toast.error(`Gagal menyegarkan data hardware: ${Utils.escapeHtml(err.message || 'Error')}`);
            }
        } finally {
            if (!isSilent && !isStale()) {
                restoreHwBtn();
            }
        }
    },
    });
})();
