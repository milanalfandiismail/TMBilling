(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const actions = {
    registerBaseline(pcId, pcKode, fromModal = false) {
        const targetKode = (pcKode || '').startsWith('PC') ? pcKode : `PC ${pcKode}`;
        Modal.confirm(
            `<div class="space-y-3 font-sans">
                <p class="text-xs sm:text-sm text-neutral-200">
                    Apakah Anda yakin ingin memperbarui baseline hardware & peripheral untuk <strong class="text-amber-400 font-mono">${this.escapeHtml(targetKode)}</strong>?
                </p>
                <div class="p-3 bg-amber-950/30 border border-amber-800/50 rounded text-[11px] sm:text-xs text-amber-200 leading-relaxed">
                    ⚠️ Gunakan tombol ini <strong>HANYA</strong> jika Anda (Owner/Admin) baru saja melakukan upgrade fisik atau mengganti periferal resmi pada <strong>${this.escapeHtml(targetKode)}</strong>.
                </div>
            </div>`,
            async () => {
                try {
                    Toast.info("Memperbarui baseline hardware & periferal...");
                    const res = await API.request(`/api/v1/kasir/monitor/register/${pcId}`, {
                        method: 'POST'
                    });
                    if (res && res.success) {
                        Toast.success(`Baseline ${targetKode} berhasil diperbarui!`);
                        this._lastFingerprint = null;
                        await this.load(false, true);
                        if (fromModal) {
                            this.showDetailModal(pcId);
                        }
                    } else {
                        Toast.error(res.error || "Gagal memperbarui baseline");
                    }
                } catch (err) {
                    Toast.error(err.message || "Gagal memperbarui baseline");
                }
            }
        );
    },

    getDiskModelNames(specs, m) {
        if (!specs && !m) return [];
        const results = [];
        const extract = (val) => {
            if (!val) return;
            if (Array.isArray(val)) {
                val.forEach(item => {
                    if (typeof item === 'string' && item.trim() && !results.includes(item.trim())) {
                        results.push(item.trim());
                    } else if (item && typeof item === 'object') {
                        const name = item.Model || item.model || item.Name || item.name || item.Caption || item.caption;
                        if (name && typeof name === 'string' && !results.includes(name.trim())) {
                            results.push(name.trim());
                        }
                    }
                });
            } else if (typeof val === 'string' && val.trim() && !results.includes(val.trim())) {
                results.push(val.trim());
            }
        };

        if (specs) {
            extract(specs.DiskModels);
            extract(specs.DiskNames);
            extract(specs.Disks);
            extract(specs.DriveModels);
            extract(specs.Drives);
            extract(specs.DiskModel);
            extract(specs.DiskName);
        }
        if (m) {
            extract(m.disk_models);
            extract(m.disk_names);
            extract(m.disk_name);
            extract(m.storage_model);
        }
        return results;
    },

    getRamModelNames(specs, m) {
        if (!specs && !m) return [];
        const results = [];
        const extract = (val) => {
            if (!val) return;
            if (Array.isArray(val)) {
                val.forEach(item => {
                    if (typeof item === 'string' && item.trim() && !results.includes(item.trim())) {
                        results.push(item.trim());
                    } else if (item && typeof item === 'object') {
                        const name = item.PartNumber || item.part_number || item.Model || item.model || item.Name || item.name;
                        if (name && typeof name === 'string' && !results.includes(name.trim())) {
                            results.push(name.trim());
                        }
                    }
                });
            } else if (typeof val === 'string' && val.trim() && !results.includes(val.trim())) {
                results.push(val.trim());
            }
        };

        if (specs) {
            extract(specs.RamModels);
            extract(specs.RamNames);
            extract(specs.RamPartNumbers);
            extract(specs.Rams);
            extract(specs.RamModel);
            extract(specs.RamName);
            extract(specs.RamPartNumber);
        }
        if (m) {
            extract(m.ram_models);
            extract(m.ram_names);
            extract(m.ram_model);
            extract(m.ram_part_number);
        }
        return results;
    },
    };
    window.__TM_HardwareCheckerParts.actions = actions;
})();
