(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const detail = {
    showDetailModal(pcId) {
        const m = (this._cachedData || []).find(p => String(p.pc_id) === String(pcId));
        if (!m) {
            Toast.error("Data spesifikasi PC tidak ditemukan");
            return;
        }

        const hasBaseline = !!m.hardware_baseline;
        const isHwMismatch = m.hardware_mismatch === true;

        let baselineSpecs = null;
        let currentSpecs = null;
        try {
            if (m.hardware_baseline) baselineSpecs = JSON.parse(m.hardware_baseline);
            if (m.hardware_current_specs) currentSpecs = JSON.parse(m.hardware_current_specs);
        } catch (err) {}

        const baseRamModels = this.getRamModelNames(baselineSpecs, m);
        const baseDiskModels = this.getDiskModelNames(baselineSpecs, m);
        const currRamModels = this.getRamModelNames(currentSpecs, m);
        const currDiskModels = this.getDiskModelNames(currentSpecs, m);

        let hwBadge = '';
        if (isHwMismatch) {
            hwBadge = `
                <span class="px-2 py-0.5 rounded bg-red-950/80 border border-red-500/80 text-red-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
                    🚨 Ditukar
                </span>`;
        } else if (hasBaseline) {
            hwBadge = `
                <span class="px-2 py-0.5 rounded bg-green-950/60 border border-green-500/50 text-green-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
                    🛡️ Aman
                </span>`;
        } else {
            hwBadge = `
                <span class="px-2 py-0.5 rounded bg-amber-950/50 border border-amber-600/50 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
                    ⚙️ Pending
                </span>`;
        }

        let alertHtml = '';
        if (isHwMismatch) {
            const cctvWindowDisplay = m.hardware_cctv_window_display || m.hardware_cctv_window || `${Utils.formatWaktuTampil(m, 'hardware_mismatch_time_display', 'hardware_mismatch_time', '--:--')} (saat booting)`;
            alertHtml = `
                <div class="p-3 bg-red-950/40 border border-red-500/40 rounded text-xs space-y-2">
                    <div class="flex items-center gap-1.5 font-bold text-red-400 uppercase tracking-wider text-xs">
                        <span>🚨</span> DETEKSI PERUBAHAN HARDWARE
                    </div>
                    <div class="font-mono text-xs pl-2.5 border-l-2 border-red-500 bg-red-950/60 p-2.5 rounded text-red-200 break-words whitespace-pre-wrap">
                        ${this.escapeHtml(m.hardware_mismatch_desc || 'Hardware signature tidak cocok')}
                    </div>
                    <div class="text-xs text-neutral-400 flex flex-wrap items-center gap-1.5">
                        <span>🎥</span> <strong class="text-neutral-300 uppercase">Estimasi CCTV:</strong> 
                        <span class="font-mono font-bold text-red-300">${this.escapeHtml(cctvWindowDisplay)}</span>
                    </div>
                </div>`;
        }

        const renderRamPills = (serials, isBaseline) => {
            if (!serials || !serials.length) return '<span class="text-neutral-600 font-mono text-xs">N/A</span>';
            return serials.map(r => {
                let isMatched = true;
                if (!isBaseline && baselineSpecs && baselineSpecs.RamSerials && baselineSpecs.RamSerials.length) {
                    isMatched = baselineSpecs.RamSerials.includes(r);
                }
                if (!isMatched) {
                    return `<span class="inline-block bg-red-950/90 text-red-200 border border-red-500 px-2 py-0.5 rounded mr-1.5 mb-1.5 font-bold text-[11px] font-mono">🚨 ${this.escapeHtml(r)}</span>`;
                }
                return `<span class="inline-block bg-[#121212] text-purple-300 border border-purple-900/50 px-2 py-0.5 rounded mr-1.5 mb-1.5 font-bold text-[11px] font-mono">🏷️ ${this.escapeHtml(r)}</span>`;
            }).join('');
        };

        const renderDiskPills = (serials, isBaseline) => {
            if (!serials || !serials.length) return '<span class="text-neutral-600 font-mono text-xs">N/A</span>';
            return serials.map(d => {
                let isMatched = true;
                if (!isBaseline && baselineSpecs && baselineSpecs.DiskSerials && baselineSpecs.DiskSerials.length) {
                    isMatched = baselineSpecs.DiskSerials.includes(d);
                }
                if (!isMatched) {
                    return `<span class="inline-block bg-red-950/90 text-red-200 border border-red-500 px-2 py-0.5 rounded mr-1.5 mb-1.5 font-bold text-[11px] font-mono">🚨 ${this.escapeHtml(d)}</span>`;
                }
                return `<span class="inline-block bg-[#121212] text-cyan-300 border border-cyan-900/50 px-2 py-0.5 rounded mr-1.5 mb-1.5 font-bold text-[11px] font-mono">💽 ${this.escapeHtml(d)}</span>`;
            }).join('');
        };

        const nicBadgeHtml = this.getNicSpeedBadge(m.nic_speed);
        const parts = window.__TM_HardwareCheckerParts || {};
        const modalContent = parts.template.buildModalContent.call(this, m, {
            hwBadge,
            alertHtml,
            renderRamPills,
            renderDiskPills,
            nicBadgeHtml,
            baselineSpecs,
            currentSpecs,
            baseRamModels,
            baseDiskModels,
            currRamModels,
            currDiskModels,
        });

        Modal.show(modalContent, null, { disableBackdropClose: false });
    },
    };
    window.__TM_HardwareCheckerParts.detail = detail;
})();
