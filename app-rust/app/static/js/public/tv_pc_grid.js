(function () {
    window.__TM_TVParts = window.__TM_TVParts || {};
    window.__TM_TVParts.pcGrid = {
    renderPCGrid() {
        const container = document.getElementById('dynamic-pc-container');
        if (!container) return;

        const pcs = this.data.pc_list || [];
        if (pcs.length === 0) {
            container.innerHTML = `
                <div id="slide-pc-empty" class="w-full h-full flex flex-col justify-start absolute inset-0 slide-fade-enter hidden">
                    <div class="mb-6"><h2 class="text-xl font-extrabold text-neutral-300">Live Komputer Map & Status</h2></div>
                    <div class="flex-1 flex items-center justify-center text-neutral-500 py-12">Tidak ada unit PC terdaftar</div>
                </div>
            `;
            return;
        }

        // Group PCs
        const pcGroups = {};
        pcs.forEach(pc => {
            const g = pc.grup || 'Reguler';
            if (!pcGroups[g]) pcGroups[g] = [];
            pcGroups[g].push(pc);
        });

        const pcGroupNames = Object.keys(pcGroups).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

        // Calculate if we need to show/activate the first one (fallback)
        const isCurrentActive = (id) => this.activeSlides[this.currentSlideIndex] === id;

        container.innerHTML = pcGroupNames.map(g => {
            const slideId = `slide-pc-${g.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
            const groupPcs = pcGroups[g] || [];
            groupPcs.sort((a, b) => (a.kode || a.nama || '').localeCompare(b.kode || b.nama || '', undefined, { numeric: true, sensitivity: 'base' }));
            const groupColor = (this.data && this.data.grup_meta && this.data.grup_meta[g] && this.data.grup_meta[g].warna) || '#3b82f6';

            const gridHtml = groupPcs.map(pc => {
                let statusClass = '';
                let customStyle = '';
                let subtitle = 'Offline';
                let durationText = '';

                const status = pc.status || 'offline';
                const isOnline = pc.status_koneksi === 'online';

                if (status === 'kosong') {
                    if (isOnline) {
                        statusClass = 'bg-emerald-950/20 border-emerald-800/40 text-emerald-400 glow-green';
                        subtitle = 'READY';
                    } else {
                        statusClass = 'bg-[#141414] border-neutral-900 text-neutral-600 opacity-50';
                        subtitle = 'OFFLINE';
                    }
                } else if (status === 'terpakai') {
                    // Group color matching for active sessions
                    statusClass = '';
                    customStyle = `background-color: ${groupColor}10; border-color: ${groupColor}40; color: ${groupColor}; box-shadow: 0 0 15px ${groupColor}15;`;
                    subtitle = pc.sesi_detail ? pc.sesi_detail.nama : 'GUEST';

                    if (pc.sesi_detail && pc.sesi_detail.sisa_waktu_menit !== undefined) {
                        const mins = pc.sesi_detail.sisa_waktu_menit;
                        if (mins <= 0) {
                            durationText = 'Habis';
                        } else if (mins >= 1440) {
                            durationText = 'Bebas';
                        } else {
                            const h = Math.floor(mins / 60);
                            const m = mins % 60;
                            durationText = h > 0 ? `${h}j` : `${m}m`;
                        }
                    }
                } else if (status === 'admin') {
                    statusClass = 'bg-amber-950/20 border-amber-800/40 text-amber-400 glow-yellow';
                    subtitle = 'ADMIN';
                } else {
                    // Fallback / Offline
                    statusClass = 'bg-[#141414] border-neutral-900 text-neutral-600 opacity-50';
                    subtitle = 'OFFLINE';
                }

                const styleAttr = customStyle ? `style="${customStyle}"` : '';

                return `
                    <div class="border rounded-xl p-3 flex flex-col justify-between h-20 transition-all ${statusClass}" ${styleAttr}>
                        <div class="flex justify-between items-start">
                            <span class="text-xs font-black tracking-wider uppercase">${pc.kode}</span>
                            ${durationText ? `<span class="text-[10px] font-black uppercase tracking-wider mono bg-neutral-900/40 px-1.5 py-0.5 rounded" style="color: ${groupColor}; border: 1px solid ${groupColor}25;">${durationText}</span>` : ''}
                        </div>
                        <div class="text-[9px] font-bold uppercase tracking-wider truncate text-neutral-400">
                            ${subtitle}
                        </div>
                    </div>
                `;
            }).join('');

            const visibilityClass = isCurrentActive(slideId) ? 'slide-fade-active' : 'hidden';

            return `
                <div id="${slideId}" class="w-full h-full flex flex-col justify-start absolute inset-0 slide-fade-enter ${visibilityClass}">
                    <div class="flex justify-between items-center mb-6">
                        <h2 class="text-xl font-extrabold text-neutral-300 uppercase tracking-wider flex items-center gap-3">
                            <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${groupColor}"></span>
                            Status Komputer - ${g.toUpperCase()}
                        </h2>
                        <!-- Legend -->
                        <div class="flex items-center gap-4 text-xs font-semibold text-neutral-400">
                            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-500"></span> Kosong</span>
                            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded" style="background-color: ${groupColor}"></span> Terpakai</span>
                            <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-neutral-800 opacity-50"></span> Offline</span>
                        </div>
                    </div>
                    <div class="flex-1 overflow-hidden min-h-0">
                        <div class="grid grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-4 h-full overflow-y-auto hide-scrollbar content-start pb-6">
                            ${gridHtml}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    };
})();
