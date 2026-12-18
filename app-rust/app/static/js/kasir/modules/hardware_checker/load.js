(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const load = {
    async load(isInitial = false, isSilent = false) {
        if (this.isLoading) return;
        this.isLoading = true;

        const container = document.getElementById('hardware-checker-container');
        const isShowingSkeleton = container && (!container.querySelector('.hardware-checker-table') || container.querySelector('.hw-skeleton-row') !== null);

        if (container && (isShowingSkeleton || isInitial) && !isSilent) {
            container.innerHTML = `
                <div class="hardware-checker-table overflow-x-auto w-full border border-[#1c1c1c] rounded scrollbar-thin">
                    <table class="w-full text-xs xl:text-sm">
                        <thead>
                            <tr class="text-[10px] xl:text-xs text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]">
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-left font-bold whitespace-nowrap min-w-[60px] sm:min-w-[90px] xl:min-w-[130px]">PC</th>
                            <th class="px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-left font-bold min-w-[150px] sm:min-w-[220px] lg:min-w-0">Spesifikasi</th>
                            <th class="px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-16 sm:w-20 xl:w-28">RAM & LAN</th>
                            <th class="px-2 xl:px-4 py-2 xl:py-3 text-center font-bold w-[110px] sm:w-[140px] xl:w-[165px]">Terakhir disinkronkan</th>
                            <th class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3 text-center font-bold whitespace-nowrap w-[104px] sm:w-[156px] xl:w-[200px]">Aksi</th>
                        </tr>
                        </thead>
                        <tbody class="divide-y divide-[#1c1c1c] bg-[#050505]">
                            ${Array.from({ length: 5 }).map(() => `
                                <tr class="hw-skeleton-row">
                                    <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 min-w-[60px] sm:min-w-[90px] xl:min-w-[130px]"><div class="h-4 w-16 bg-[#202020] rounded"></div></td>
                                    <td class="px-1 sm:px-2 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 min-w-[150px] sm:min-w-[220px] lg:min-w-0"><div class="h-4 w-32 bg-[#1a1a1a] rounded"></div></td>
                                    <td class="px-1 sm:px-1.5 xl:px-3 py-1.5 sm:py-2 xl:py-3.5 text-center w-16 sm:w-20 xl:w-28"><div class="h-4 w-12 bg-[#181818] rounded mx-auto"></div></td>
                                    <td class="px-2 xl:px-4 py-2 xl:py-3.5 text-center w-[110px] sm:w-[140px] xl:w-[165px]"><div class="h-4 w-16 bg-[#161616] rounded mx-auto"></div></td>
                                    <td class="px-1 sm:px-2 xl:px-4 py-1.5 sm:py-2 xl:py-3.5 text-center w-[104px] sm:w-[156px] xl:w-[200px]"><div class="h-6 w-20 bg-[#1f1f1f] rounded mx-auto"></div></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        try {
            const result = await window.API.monitor.all();
            if (result && result.success) {
                this._cachedData = Array.isArray(result.data) ? result.data : [];
                this.populateGroupFilter(this._cachedData);

                const fingerprint = JSON.stringify(result.data) + `_group_${this.filterGroup}`;
                if (!isSilent || this._lastFingerprint !== fingerprint || isShowingSkeleton) {
                    this._lastFingerprint = fingerprint;
                    this.render(this._cachedData);
                }
            } else if (!isSilent) {
                Toast.error("Gagal memuat status hardware checker");
            }
        } catch (error) {
            if (!isSilent) {
                console.error('[HardwareChecker] Load error:', error);
                Toast.error("Gagal memuat status hardware checker");
                if (container) {
                    container.innerHTML = '<div class="text-center py-10 text-red-400 text-sm font-medium">Gagal memuat data hardware checker.</div>';
                }
            }
        } finally {
            this.isLoading = false;
        }
    },

    populateGroupFilter(data) {
        const select = document.getElementById('hc-group-filter');
        if (!select) return;

        const currentVal = select.value || this.filterGroup || 'all';
        const groupMap = new Map();

        (data || []).forEach(m => {
            const gid = m.pc_grup_id !== null && m.pc_grup_id !== undefined ? String(m.pc_grup_id) : '0';
            const gname = m.pc_grup_nama || 'REGULER';
            if (!groupMap.has(gid)) {
                groupMap.set(gid, { id: Number(gid), name: gname });
            }
        });

        const sortedGroups = Array.from(groupMap.values()).sort((a, b) => a.id - b.id);

        let optionsHtml = '<option value="all">Semua Grup</option>';
        sortedGroups.forEach(g => {
            optionsHtml += `<option value="${g.id}">${this.escapeHtml(g.name.toUpperCase())}</option>`;
        });

        select.innerHTML = optionsHtml;
        if (sortedGroups.some(g => String(g.id) === currentVal) || currentVal === 'all') {
            select.value = currentVal;
            this.filterGroup = currentVal;
        } else {
            select.value = 'all';
            this.filterGroup = 'all';
        }
    },

    onGroupFilterChange(val) {
        this.filterGroup = val;
        this._lastFingerprint = null;
        if (this._cachedData && this._cachedData.length > 0) {
            this.render(this._cachedData);
        }
    },
    };
    window.__TM_HardwareCheckerParts.load = load;
})();
