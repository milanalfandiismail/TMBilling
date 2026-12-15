/**
 * Dashboard Detail Modal - Hardware Specs & Polling Sub-module
 * Menangani tampilan audit spesifikasi hardware, component diffing, telemetry live update, dan registrasi baseline.
 */
window.DashboardModalHardware = {
    showHardwareView(pcId, pcKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        document.getElementById('view-action-menu')?.classList.add('hidden');
        document.getElementById('view-process-list')?.classList.add('hidden');
        document.getElementById('view-remote-client')?.classList.add('hidden');
        document.getElementById('view-hardware-specs')?.classList.remove('hidden');
        document.getElementById('modal-card-main-footer')?.classList.add('hidden');
        
        this.currentHardwarePcId = pcId;
        this.currentHardwarePcKode = pcKode;
        this.loadHardwareData(pcId, pcKode, false);

        if (this._hardwarePollingTimer) clearInterval(this._hardwarePollingTimer);
        this._hardwarePollingTimer = setInterval(() => {
            const hwView = document.getElementById('view-hardware-specs');
            if (hwView && !hwView.classList.contains('hidden') && this.currentPcId && this.currentHardwarePcId === this.currentPcId) {
                this.loadHardwareData(this.currentHardwarePcId, this.currentHardwarePcKode || pcKode, true);
            }
        }, 3000);
    },

    backFromHardware() {
        if (this._hardwarePollingTimer) {
            clearInterval(this._hardwarePollingTimer);
            this._hardwarePollingTimer = null;
        }
        this.currentHardwarePcId = null;
        this.currentHardwarePcKode = null;
        this._lastHwFingerprint = null;
        this._lastHwStructureKey = null;
        this._lastHwData = null;
        this._lastHwPcId = null;

        document.getElementById('view-hardware-specs')?.classList.add('hidden');
        document.getElementById('view-action-menu')?.classList.remove('hidden');
        document.getElementById('modal-card-main-footer')?.classList.remove('hidden');
    },

    getHwTempBadge(temp) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (temp == null || temp === '-' || temp === 0) return `<span class="text-neutral-600 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>`;
        const tempVal = parseFloat(temp);
        if (isNaN(tempVal)) return `<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">${escapeHtml(temp)}</span>`;
        if (tempVal >= 78) {
            return `<span class="px-2 py-0.5 rounded bg-red-950/80 border border-red-500 text-red-200 font-mono font-black text-xs lg:max-xl:text-xs xl:text-base uppercase shadow-sm shadow-red-950/50 flex items-center gap-1">🔥 ${tempVal}°C (HOT)</span>`;
        }
        if (tempVal >= 65) {
            return `<span class="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/80 text-amber-300 font-mono font-bold text-xs lg:max-xl:text-xs xl:text-base flex items-center gap-1">⚠️ ${tempVal}°C (WARM)</span>`;
        }
        return `<span class="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/60 text-emerald-300 font-mono font-bold text-xs lg:max-xl:text-xs xl:text-base flex items-center gap-1">❄️ ${tempVal}°C (NORMAL)</span>`;
    },

    getHwNicBadge(speed) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!speed || speed === '-' || speed === 'Unknown') return '<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>';
        const s = String(speed).toLowerCase();
        let isGigabitOrMore = false;
        if (s.includes('gbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1.0;
        } else if (s.includes('mbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1000.0;
        }

        if (isGigabitOrMore) {
            return `<span class="px-2 py-0.5 rounded border border-emerald-500/60 bg-emerald-950/60 text-emerald-300 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base flex items-center gap-1 shadow-sm shadow-emerald-950/40">⚡ ${escapeHtml(speed)} (Gigabit OK)</span>`;
        } else {
            return `<span class="px-2 py-0.5 rounded border border-red-500 bg-red-950/80 text-red-200 font-black font-mono text-xs lg:max-xl:text-xs xl:text-base flex items-center gap-1 shadow-sm shadow-red-950/50">⚠️ ${escapeHtml(speed)} (< 1 Gbps)</span>`;
        }
    },

    getHwCpuBadge(name) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!name || name === '-') return '<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>';
        const n = String(name).toLowerCase();
        if (n.includes('intel') || n.includes('core') || n.includes('i3') || n.includes('i5') || n.includes('i7') || n.includes('i9') || n.includes('xeon')) {
            return `<span class="text-sky-300 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🔹 ${escapeHtml(name)}</span>`;
        }
        if (n.includes('amd') || n.includes('ryzen') || n.includes('threadripper') || n.includes('athlon')) {
            return `<span class="text-amber-400 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🔸 ${escapeHtml(name)}</span>`;
        }
        return `<span class="text-neutral-200 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🖥️ ${escapeHtml(name)}</span>`;
    },

    getHwGpuBadge(name) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!name || name === '-') return '<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>';
        const n = String(name).toLowerCase();
        if (n.includes('nvidia') || n.includes('geforce') || n.includes('rtx') || n.includes('gtx')) {
            return `<span class="text-emerald-400 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🟢 ${escapeHtml(name)}</span>`;
        }
        if (n.includes('radeon') || n.includes('rx') || n.includes('amd')) {
            return `<span class="text-rose-400 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🔴 ${escapeHtml(name)}</span>`;
        }
        if (n.includes('arc') || n.includes('iris') || n.includes('intel')) {
            return `<span class="text-cyan-400 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🔵 ${escapeHtml(name)}</span>`;
        }
        return `<span class="text-emerald-400 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(name)}">🎮 ${escapeHtml(name)}</span>`;
    },

    getHwRamBadge(ram) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!ram || ram === '-') return '<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>';
        return `<span class="px-2 py-0.5 rounded border border-purple-800/60 bg-purple-950/50 text-purple-300 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base flex items-center gap-1 w-fit">💾 ${escapeHtml(ram)}</span>`;
    },

    getHwMbBadge(mb) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!mb || mb === '-') return '<span class="text-neutral-500 font-mono text-xs lg:max-xl:text-xs xl:text-base">-</span>';
        return `<span class="text-amber-300 font-bold font-mono text-xs lg:max-xl:text-xs xl:text-base truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[220px] xl:max-w-[280px]" title="${escapeHtml(mb)}">🎛️ ${escapeHtml(mb)}</span>`;
    },

    getHwStatusBadge(hwData) {
        if (!hwData) {
            return `<span class="px-2.5 py-1 rounded bg-amber-900/40 border border-amber-600/50 text-amber-300 text-[10px] lg:max-xl:text-xs xl:text-sm font-black uppercase tracking-wider font-mono">⚙️ Menunggu Telemetry</span>`;
        }
        const isHwMismatch = hwData.hardware_mismatch === true;
        const hasBaseline = !!hwData.hardware_baseline;

        if (isHwMismatch) {
            return `
                <span class="px-2.5 py-1 rounded bg-red-900/60 border border-red-500 text-red-200 text-[10px] lg:max-xl:text-xs xl:text-xs font-black uppercase tracking-wider flex items-center gap-1 font-mono shadow-sm shadow-red-950/50">
                    🚨 Hardware Ditukar / Hilang
                </span>`;
        } else if (hasBaseline) {
            return `
                <span class="px-2.5 py-1 rounded bg-green-950/60 border border-green-500/60 text-green-300 text-[10px] lg:max-xl:text-xs xl:text-xs font-black uppercase tracking-wider flex items-center gap-1 font-mono shadow-sm shadow-green-950/40">
                    🛡️ Internal Aman
                </span>`;
        } else {
            return `
                <span class="px-2.5 py-1 rounded bg-amber-900/50 border border-amber-600/50 text-amber-300 text-[10px] lg:max-xl:text-xs xl:text-xs font-black uppercase tracking-wider font-mono">
                    ⚙️ Menunggu Telemetry
                </span>`;
        }
    },

    renderRamPills(serials, isBaseline, baselineSpecs) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!serials || !serials.length) return '<span class="text-neutral-600 font-mono text-xs lg:max-xl:text-xs xl:text-base">N/A</span>';
        return serials.map(r => {
            let isMatched = true;
            if (!isBaseline && baselineSpecs && baselineSpecs.RamSerials && baselineSpecs.RamSerials.length) {
                isMatched = baselineSpecs.RamSerials.includes(r);
            }
            if (!isMatched) {
                return `<span class="inline-block bg-red-950/80 text-red-200 border border-red-500 px-2 py-0.5 rounded mr-1 mb-1 font-bold text-[10px] lg:max-xl:text-xs xl:text-sm font-mono">🚨 ${escapeHtml(r)} (Tukar!)</span>`;
            }
            return `<span class="inline-block bg-[#121212] text-purple-300 border border-purple-900/50 px-2 py-0.5 rounded mr-1 mb-1 font-bold text-[10px] lg:max-xl:text-xs xl:text-sm font-mono">🏷️ ${escapeHtml(r)}</span>`;
        }).join('');
    },

    renderDiskPills(serials, isBaseline, baselineSpecs) {
        const escapeHtml = (str) => {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        };

        if (!serials || !serials.length) return '<span class="text-neutral-600 font-mono text-xs lg:max-xl:text-xs xl:text-base">N/A</span>';
        return serials.map(d => {
            let isMatched = true;
            if (!isBaseline && baselineSpecs && baselineSpecs.DiskSerials && baselineSpecs.DiskSerials.length) {
                isMatched = baselineSpecs.DiskSerials.includes(d);
            }
            if (!isMatched) {
                return `<span class="inline-block bg-red-950/80 text-red-200 border border-red-500 px-2 py-0.5 rounded mr-1 mb-1 font-bold text-[10px] lg:max-xl:text-xs xl:text-sm font-mono">🚨 ${escapeHtml(d)} (Tukar!)</span>`;
            }
            return `<span class="inline-block bg-[#121212] text-cyan-300 border border-cyan-900/50 px-2 py-0.5 rounded mr-1 mb-1 font-bold text-[10px] lg:max-xl:text-xs xl:text-sm font-mono">💽 ${escapeHtml(d)}</span>`;
        }).join('');
    },

    updateHardwareTelemetryInPlace(pcId, pcKode, hwData) {
        if (!hwData) return false;
        const lastUpdateEl = document.getElementById('modal-hw-last-update');
        const cpuUsageValEl = document.getElementById('modal-hw-cpu-usage-val');
        const cpuUsageBarEl = document.getElementById('modal-hw-cpu-usage-bar');
        const cpuTempEl = document.getElementById('modal-hw-cpu-temp-val');
        const gpuTempEl = document.getElementById('modal-hw-gpu-temp-val');
        const activeWinEl = document.getElementById('modal-hw-active-window-val');
        const lastSyncEl = document.getElementById('modal-hw-last-sync-val');
        const cctvHintEl = document.getElementById('modal-hw-cctv-hint');

        if (!lastUpdateEl || !cpuUsageValEl || !cpuUsageBarEl || !cpuTempEl || !gpuTempEl) {
            return false;
        }

        const cpuUsage = typeof hwData.cpu_usage === 'number' ? hwData.cpu_usage : (parseInt(hwData.cpu_usage, 10) || 0);
        let cpuLoadTextColor = 'text-cyan-400';
        let cpuBarColor = 'bg-cyan-500';
        if (cpuUsage >= 80) {
            cpuLoadTextColor = 'text-red-400';
            cpuBarColor = 'bg-red-500';
        } else if (cpuUsage >= 50) {
            cpuLoadTextColor = 'text-amber-400';
            cpuBarColor = 'bg-amber-500';
        }

        lastUpdateEl.textContent = hwData.last_update || 'Baru saja';
        cpuUsageValEl.textContent = `${cpuUsage}%`;
        cpuUsageValEl.className = `text-base lg:max-xl:text-xl xl:text-2xl 2xl:text-3xl font-black font-mono ${cpuLoadTextColor} mt-0.5`;
        cpuUsageBarEl.className = `${cpuBarColor} h-full rounded-full transition-all duration-300`;
        cpuUsageBarEl.style.width = `${Math.min(100, Math.max(0, cpuUsage))}%`;
        cpuTempEl.innerHTML = this.getHwTempBadge(hwData.cpu_temp);
        gpuTempEl.innerHTML = this.getHwTempBadge(hwData.gpu_temp);

        if (activeWinEl) {
            const winTitle = hwData.active_window || '-';
            activeWinEl.textContent = `🪟 ${winTitle}`;
            activeWinEl.setAttribute('title', winTitle);
        }
        if (lastSyncEl) {
            lastSyncEl.textContent = hwData.last_update || hwData.hardware_last_sync || '-';
        }
        if (cctvHintEl) {
            cctvHintEl.textContent = `> ${hwData.last_update || hwData.hardware_last_sync || 'Waktu PC Mati'}`;
        }
        return true;
    },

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

};
