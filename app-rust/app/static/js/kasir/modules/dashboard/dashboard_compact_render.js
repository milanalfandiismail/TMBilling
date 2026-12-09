Object.assign(CompactGrid, {
    render(data) {
        const container = document.getElementById('pc-area');
        if (!container) {
            console.error('[CompactGrid] #pc-area not found!');
            return;
        }

        let html = '';
        const meta = data.grup_meta || {};
        const allGroups = Object.keys(data.by_grup || {});
        const groupsToRender = Dashboard.activeGrup === 'semua'
            ? allGroups.sort((a, b) => {
                const idA = Number(meta[a]?.id || 0);
                const idB = Number(meta[b]?.id || 0);
                return idA !== idB ? idA - idB : a.localeCompare(b);
            })
            : [Dashboard.activeGrup];

        const isAdmin = (document.body.dataset.kasirRole || '') === 'admin';
        const isMobile = window.innerWidth < 768;
        const capacity = this._getScreenCapacity();

        groupsToRender.forEach(grupKey => {
            const rawPcs = data.by_grup[grupKey] || [];
            const pcs = (Dashboard.activeStatusFilter && Dashboard.activeStatusFilter !== 'semua')
                ? rawPcs.filter(p => Dashboard.matchesStatusFilter(p))
                : [...rawPcs];
            if (pcs.length === 0) return;

            // Mobile strictly enforces Auto-Sort (or when status filter is active, show compactly)
            const isAutoSort = isMobile || (Dashboard.activeStatusFilter && Dashboard.activeStatusFilter !== 'semua') || (localStorage.getItem('map_autosort_' + grupKey) === 'true');

            // Sorting logic for Auto-Sort
            if (isAutoSort) {
                pcs.sort((a, b) => a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: 'base' }));
            }

            const gs = this._getGridSize(grupKey);
            const cols = gs.cols || 12;
            const rows = gs.rows || 7;

            const activeCount = pcs.filter(p => p.status === 'terpakai').length;

            const mapped = pcs.filter(p => p.pos_x >= 0 && p.pos_y >= 0);
            const unmapped = pcs.filter(p => p.pos_x < 0 || p.pos_y < 0);

            const totalPages = Math.max(1, Math.ceil(cols / capacity));
            const currentPage = Math.min(totalPages, Math.max(1, this._groupPages[grupKey] || 1));
            const offset = (currentPage - 1) * capacity;
            const startCol = offset + 1;
            const endCol = Math.min(cols, currentPage * capacity);
            const isCrossScreen = !isMobile && !isAutoSort && totalPages > 1;

            let initialDotsHtml = '';
            for (let p = 1; p <= totalPages; p++) {
                const isActive = (p === currentPage);
                initialDotsHtml += `
                    <button onclick="CompactGrid.goToColPage('${grupKey}', ${p})" 
                            title="Lompat ke Halaman ${p}"
                            class="inline-block h-1.5 rounded-full transition-all ${isActive ? 'w-3 bg-indigo-500' : 'w-1.5 bg-neutral-600 hover:bg-neutral-400 cursor-pointer'}">
                    </button>
                `;
            }

            // Group Header with Auto-Sort button
            html += `
                <div class="mb-8">
                    <div class="flex items-center justify-between mb-4 pb-2 border-b border-[#252525]">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h4 class="text-xs font-bold text-neutral-300 tracking-wider uppercase">${grupKey.toUpperCase()}</h4>
                            <span class="text-xs text-neutral-400 font-mono font-bold">${activeCount} / ${pcs.length} AKTIF</span>
                            ${!isMobile ? `<span class="text-xs text-neutral-500 font-mono">(${cols}×${rows})</span>` : ''}
                        </div>
                        
                        <div class="flex items-center gap-2">

                            <!-- Auto-Sort Toggle Button (hidden on mobile) -->
                            <button onclick="CompactGrid.toggleAutoSort('${grupKey}')" 
                                class="px-2.5 py-1 rounded text-xs font-semibold border transition-all items-center gap-1.5 md:inline-flex hidden
                                ${isAutoSort
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-neutral-800 border-neutral-700 hover:bg-neutral-700 text-neutral-300'}">
                                🔄 Auto-Sort
                            </button>
                            
                            ${isAdmin && !isAutoSort && !isMobile ? `
                            <button onclick="MapView.openEditor('${grupKey}')" class="px-2.5 py-1 bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 hover:border-neutral-500 rounded text-xs text-neutral-200 font-semibold transition-colors shrink-0 md:inline-flex hidden">
                                ✏️ Edit Denah
                            </button>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Grid Container -->
                    ${isAutoSort ? (isMobile ? `
                        <!-- Auto-Sort Mobile Grid: 2 columns natural wrap -->
                        <div class="grid gap-2 grid-cols-2 sm:grid-cols-4 p-1">
                            ${pcs.map(pc => {
                        return `
                                    <div>
                                        ${this.renderCompactCard(pc)}
                                    </div>
                                `;
                    }).join('')}
                        </div>
                    ` : `
                        <!-- Auto-Sort Grid: flows naturally in 8 (lg), 10 (xl), 12 (2xl) columns without overflow clipping -->
                        <div class="auto-grid-wrapper w-full p-1">
                            <div class="auto-grid-container grid gap-2 grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 auto-rows-fr">
                                ${pcs.map(pc => {
                        return `
                                        <div>
                                            ${this.renderCompactCard(pc)}
                                        </div>
                                    `;
                    }).join('')}
                            </div>
                        </div>
                    `) : `
                        <!-- Manual Layout Grid: uses absolute pos_x / pos_y with paged sliding if cols > capacity -->
                        <div class="manual-grid-viewport overflow-hidden w-full p-1 relative" data-grup="${grupKey}">
                            <div class="manual-grid-container grid gap-2 auto-rows-fr" 
                                 data-grup="${grupKey}"
                                 data-cols="${cols}" 
                                 data-rows="${rows}"
                                 data-offset="${offset}"
                                 style="
                                    grid-template-columns: repeat(${cols}, minmax(0, 1fr)); 
                                    grid-template-rows: repeat(${rows}, minmax(0, 1fr));
                                 ">
                                ${mapped.map(pc => {
                        return `
                                        <div style="grid-column: ${pc.pos_x + 1}; grid-row: ${pc.pos_y + 1};">
                                            ${this.renderCompactCard(pc)}
                                        </div>
                                    `;
                    }).join('')}
                            </div>
                        </div>

                        <!-- Footer Bar Navigasi Kolom Noir di Bawah Denah -->
                        <div id="group-col-nav-${grupKey}" 
                             style="display: ${isCrossScreen ? 'flex' : 'none'};"
                             class="items-center justify-between py-1.5 2xl:py-2 px-3 mt-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs font-mono select-none">
                            <button onclick="CompactGrid.prevColPage('${grupKey}')" 
                                id="group-prev-btn-${grupKey}"
                                ${currentPage <= 1 ? 'disabled' : ''} 
                                title="Lihat kolom sebelumnya"
                                class="px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 ${currentPage <= 1 ? 'text-neutral-600 cursor-not-allowed bg-transparent' : 'text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer'}">
                                &larr; Prev
                            </button>
                            <div class="flex items-center gap-2">
                                <span id="group-nav-label-${grupKey}" class="text-neutral-400 text-[11px] sm:text-xs">
                                    Bagian Denah: Kolom <strong class="text-neutral-100">${startCol}–${endCol}</strong> dari <strong class="text-neutral-100">${cols}</strong> <span class="text-neutral-500 font-normal hidden sm:inline">(Hal ${currentPage}/${totalPages})</span>
                                </span>
                                <div id="group-nav-dots-${grupKey}" class="flex items-center gap-1.5 ml-1">
                                    ${initialDotsHtml}
                                </div>
                            </div>
                            <button onclick="CompactGrid.nextColPage('${grupKey}')" 
                                id="group-next-btn-${grupKey}"
                                ${currentPage >= totalPages ? 'disabled' : ''} 
                                title="Lihat kolom berikutnya"
                                class="px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 ${currentPage >= totalPages ? 'text-neutral-600 cursor-not-allowed bg-transparent' : 'text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer'}">
                                Next &rarr;
                            </button>
                        </div>
                        
                        <!-- Unmapped Section -->
                        ${unmapped.length > 0 ? `
                        <div class="mt-3 p-3 bg-[#0c0c0c] border border-dashed border-[#1c1c1c] rounded-lg">
                            <span class="text-[10px] text-neutral-500 uppercase font-bold block mb-2">Belum Dipetakan:</span>
                            <div class="flex flex-wrap gap-2">
                                ${unmapped.map(pc => {
                        return `
                                        <div class="w-[150px] shrink-0">
                                            ${this.renderCompactCard(pc)}
                                        </div>
                                    `;
                    }).join('')}
                            </div>
                        </div>
                        ` : ''}
                    `}
                </div>
            `;
        });
        const hasAnyPc = (data.pc_list || []).length > 0;
        const filterLabels = { aktif: 'Aktif', kosong: 'Kosong', hampir_habis: 'Hampir Habis ≤5m', offline: 'Offline' };
        const activeFilterLabel = filterLabels[Dashboard.activeStatusFilter];
        const emptyStateHtml = (hasAnyPc && activeFilterLabel) ? `
            <div class="flex flex-col items-center justify-center py-16 sm:py-20 text-neutral-500 w-full px-4">
                <p class="text-xs sm:text-sm lg:text-base font-bold uppercase tracking-wider text-neutral-300 text-center">Tidak Ada PC dengan Status ${activeFilterLabel}</p>
                <p class="text-[11px] lg:text-xs text-neutral-500 mt-1 text-center">Tidak ditemukan unit PC yang sesuai filter saat ini.</p>
                <button type="button" onclick="Dashboard.setStatusFilter('semua')" class="mt-3 px-3 py-1.5 rounded bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-xs font-semibold transition-colors">Tampilkan Semua PC</button>
            </div>
        ` : `
            <div class="flex flex-col items-center justify-center py-24 text-neutral-500 w-full">
                <div class="w-12 h-12 rounded-full bg-[#141414] border border-[#222] flex items-center justify-center mb-3 text-neutral-500 text-xl">
                    🖥️
                </div>
                <p class="text-xs lg:text-base font-bold uppercase tracking-wider text-neutral-400">Belum Ada Data PC</p>
                <p class="text-[10px] lg:text-xs text-neutral-600 mt-1 text-center">Tambahkan unit PC dan grup di tab data master</p>
            </div>
        `;

        container.innerHTML = html || emptyStateHtml;
        Dashboard.attachEvents();
        if (window.DashboardSelection) {
            window.DashboardSelection.init();
            window.DashboardSelection.updateUI();
        }

        // Langsung apply border color inline setelah innerHTML agar warna grup tampil di frame pertama tanpa jeda
        if (data && data.pc_list && data.grup_meta) {
            document.querySelectorAll('.pc-card-item').forEach(cardEl => {
                const pcId = parseInt(cardEl.dataset.pcId, 10);
                const pc = data.pc_list.find(p => p.id === pcId);
                if (!pc) return;
                const grup = pc.grup || '';
                const customColor = data.grup_meta?.[grup]?.warna || '#737373';
                const isLostConnection = (pc.status === 'terpakai') && (pc.status_koneksi === 'no_heartbeat' || pc.status_koneksi === 'offline');
                const isOnline = pc.status_koneksi === 'online' || pc.online === true || pc.status === 'terpakai' || pc.is_admin_mode;
                const isSpeedDrop = !isLostConnection && isOnline && this.isNicSpeedDrop(pc.nic_speed);
                if (!isLostConnection && !isSpeedDrop) {
                    cardEl.style.borderColor = `${customColor}80`;
                } else {
                    cardEl.style.borderColor = '';
                }
            });
        }

        this.adjustGridScale();
        requestAnimationFrame(() => {
            this.adjustGridScale();
        });
    },

    adjustGridScale() {
        document.querySelectorAll('.manual-grid-viewport').forEach(viewport => {
            const grupKey = viewport.dataset.grup;
            if (grupKey) {
                this.updateGroupSlideUI(grupKey, false);
            }
        });

        document.querySelectorAll('.auto-grid-wrapper').forEach(wrapper => {
            const grid = wrapper.querySelector('.auto-grid-container');
            if (grid) {
                grid.style.width = '100%';
                grid.style.transform = 'none';
            }
            wrapper.style.height = '';
        });
    }
});
