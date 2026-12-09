// app/static/js/kasir/modules/dashboard/dashboard_compact.js

const CompactGrid = {
    _groupPages: {},
    _groupOffsets: {},

    renderTabs(data) {
        const container = document.getElementById('dashboard-tabs');
        if (!container) return;

        const meta = data.grup_meta || {};
        const groups = Object.keys(data.by_grup || {}).sort((a, b) => {
            const idA = Number(meta[a]?.id || 0);
            const idB = Number(meta[b]?.id || 0);
            return idA !== idB ? idA - idB : a.localeCompare(b);
        });

        let html = `
            <button onclick="Dashboard.setGrup('semua')" 
                class="px-3.5 py-1.5 rounded text-xs font-bold transition-all border
                ${Dashboard.activeGrup === 'semua'
                ? 'bg-neutral-100 text-black border-neutral-100 font-extrabold'
                : 'bg-[#0c0c0c] border-[#1c1c1c] text-neutral-400 hover:text-neutral-100 hover:bg-[#121212]'}">
                SEMUA ZONA
            </button>
        `;

        groups.forEach(g => {
            const isActive = Dashboard.activeGrup === g;
            const customColor = meta[g]?.warna || '#737373';
            const safeG = Utils.escapeHtml(g);
            const safeColor = Utils.escapeHtml(customColor);

            html += `
                <button data-grup="${safeG}" onclick="Dashboard.setGrup(this.dataset.grup)" 
                    class="px-3.5 py-1.5 rounded text-xs font-bold transition-all border flex items-center gap-1.5
                    ${isActive
                    ? 'bg-neutral-100 text-black border-neutral-100 font-extrabold'
                    : 'bg-[#0c0c0c] border-[#1c1c1c] text-neutral-400 hover:text-neutral-100 hover:bg-[#121212]'}">
                    <span class="w-1.5 h-1.5 rounded-full" style="background-color: ${safeColor}"></span>
                    ${safeG.toUpperCase()}
                </button>
            `;
        });

        container.innerHTML = html;
        this.renderStatusFilters(data);
    },

    renderStatusFilters(data) {
        const el = document.getElementById('dashboard-status-filters');
        if (!el || !data) return;
        const all = (data.pc_list || []).filter(p => Dashboard.activeGrup === 'semua' || p.grup === Dashboard.activeGrup);
        const cur = Dashboard.activeStatusFilter || 'semua';
        const items = [
            { id: 'semua', label: 'Semua', count: all.length, cls: 'bg-neutral-100 text-black border-neutral-100' },
            { id: 'aktif', label: 'Aktif', count: all.filter(p => Dashboard.matchesStatusFilter(p, 'aktif')).length, cls: 'bg-sky-500/20 text-sky-300 border-sky-500/50' },
            { id: 'kosong', label: 'Kosong', count: all.filter(p => Dashboard.matchesStatusFilter(p, 'kosong')).length, cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' },
            { id: 'hampir_habis', label: 'Hampir Habis ≤5m', count: all.filter(p => Dashboard.matchesStatusFilter(p, 'hampir_habis')).length, cls: 'bg-amber-500/20 text-amber-300 border-amber-500/50' },
            { id: 'offline', label: 'Offline', count: all.filter(p => Dashboard.matchesStatusFilter(p, 'offline')).length, cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50' }
        ];
        const filtersHtml = items.map(it => {
            const active = cur === it.id;
            const style = active ? `${it.cls} font-extrabold` : 'bg-[#121212] text-neutral-400 border-[#222] hover:border-neutral-500 hover:text-neutral-200';
            return `<button type="button" onclick="Dashboard.setStatusFilter('${it.id}')" class="px-2 py-1 text-[10px] sm:px-2.5 sm:py-1 sm:text-[11px] md:px-3 md:py-1.5 md:text-xs lg:px-2.5 lg:py-1 lg:text-[11px] xl:px-3 xl:py-1.5 xl:text-xs 2xl:px-3 2xl:py-1.5 2xl:text-xs rounded font-semibold border transition-all flex items-center gap-1.5 whitespace-nowrap ${style}">
                <span>${it.label}</span><span class="font-mono opacity-80">(${it.count})</span>
            </button>`;
        }).join('');
        const keyCls = 'text-amber-300 font-semibold';
        el.innerHTML = `<div class="flex flex-wrap items-center gap-1.5 sm:gap-2">${filtersHtml}</div>
            <div class="hidden lg:inline-flex lg:self-start 2xl:self-auto lg:flex-wrap 2xl:flex-nowrap lg:items-center lg:gap-x-2 lg:gap-y-1 lg:px-2.5 lg:py-1 lg:text-[11px] xl:gap-x-2.5 xl:px-3 xl:py-1 xl:text-xs 2xl:gap-x-2.5 2xl:px-3 2xl:py-1.5 2xl:text-xs rounded border-l-2 border-amber-400 bg-amber-500/10 select-none pointer-events-none text-neutral-300">
                <span class="text-amber-400 font-bold uppercase tracking-wider lg:text-[10px] xl:text-[11px] 2xl:text-[11px]">Tips:</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Klik Kiri / Kanan PC</span> = Menu</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Tahan Klik Kiri + Tarik</span> = Pilih Banyak PC</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Ctrl + Klik Kiri</span> = Pilih Satu-Satu</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Alt + Tahan Klik Kiri &amp; Tarik PC</span> = Pindah PC</span>
            </div>`;
    },

    _getGridSize(grup) {
        try {
            var s = localStorage.getItem('map_grid_' + grup);
            if (s) {
                var p = JSON.parse(s);
                return { cols: p.c || 12, rows: p.r || 7 };
            }
        } catch (e) { }
        return { cols: 12, rows: 7 };
    },

    _setGridSize(grup, cols, rows) {
        try {
            localStorage.setItem('map_grid_' + grup, JSON.stringify({ c: cols, r: rows }));
        } catch (e) { }
    },

    _getScreenCapacity() {
        const w = window.innerWidth;
        if (w >= 1536) return 12; // 2xl
        if (w >= 1280) return 10; // xl
        if (w >= 1024) return 8;  // lg
        if (w >= 768) return 6;   // md
        return 4; // sm / mobile fallback
    },

    updateGroupSlideUI(grupKey, animate = false) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const currentPage = Math.min(totalPages, Math.max(1, this._groupPages[grupKey] || 1));
        this._groupPages[grupKey] = currentPage;

        const offset = (currentPage - 1) * capacity;
        const startCol = offset + 1;
        const endCol = Math.min(cols, currentPage * capacity);

        const viewport = document.querySelector(`.manual-grid-viewport[data-grup="${grupKey}"]`);
        if (!viewport) return;
        const grid = viewport.querySelector(`.manual-grid-container[data-grup="${grupKey}"]`);
        if (!grid) return;

        const compStyle = window.getComputedStyle(viewport);
        const padLeft = parseFloat(compStyle.paddingLeft) || 0;
        const padRight = parseFloat(compStyle.paddingRight) || 0;
        const innerWidth = viewport.clientWidth - padLeft - padRight;
        if (innerWidth <= 0) return;

        if (totalPages > 1) {
            const gap = 8;
            const colWidth = (innerWidth - ((capacity - 1) * gap)) / capacity;
            const totalGridWidth = (cols * colWidth) + ((cols - 1) * gap);
            const translateX = -(offset * (colWidth + gap));

            grid.style.transition = animate ? 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)' : 'none';
            grid.style.width = totalGridWidth + 'px';
            grid.style.gridTemplateColumns = `repeat(${cols}, ${colWidth}px)`;
            grid.style.transform = `translateX(${translateX}px)`;
        } else {
            grid.style.transition = 'none';
            grid.style.width = '100%';
            grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
            grid.style.transform = 'none';
        }

        const colNav = document.getElementById(`group-col-nav-${grupKey}`);
        if (colNav) {
            colNav.style.display = (totalPages > 1) ? 'flex' : 'none';
        }

        const prevBtn = document.getElementById(`group-prev-btn-${grupKey}`);
        const nextBtn = document.getElementById(`group-next-btn-${grupKey}`);
        const navLabel = document.getElementById(`group-nav-label-${grupKey}`);
        const navDots = document.getElementById(`group-nav-dots-${grupKey}`);

        if (prevBtn) {
            prevBtn.disabled = (currentPage <= 1);
            if (currentPage <= 1) {
                prevBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-600 cursor-not-allowed bg-transparent';
            } else {
                prevBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer';
            }
        }
        if (nextBtn) {
            nextBtn.disabled = (currentPage >= totalPages);
            if (currentPage >= totalPages) {
                nextBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-600 cursor-not-allowed bg-transparent';
            } else {
                nextBtn.className = 'px-2.5 py-1 rounded text-xs font-mono transition-all flex items-center gap-1 text-neutral-300 hover:text-white hover:bg-[#161616] cursor-pointer';
            }
        }
        if (navLabel) {
            navLabel.innerHTML = `Bagian Denah: Kolom <strong class="text-neutral-100">${Number(startCol)}–${Number(endCol)}</strong> dari <strong class="text-neutral-100">${Number(cols)}</strong> <span class="text-neutral-500 font-normal hidden sm:inline">(Hal ${Number(currentPage)}/${Number(totalPages)})</span>`;
        }
        if (navDots) {
            let dotsHtml = '';
            for (let p = 1; p <= totalPages; p++) {
                const isActive = (p === currentPage);
                dotsHtml += `
                    <button onclick="CompactGrid.goToColPage('${grupKey}', ${p})" 
                            title="Lompat ke Halaman ${p}"
                            class="inline-block h-1.5 rounded-full transition-all ${isActive ? 'w-3 bg-indigo-500' : 'w-1.5 bg-neutral-600 hover:bg-neutral-400 cursor-pointer'}">
                    </button>
                `;
            }
            navDots.innerHTML = dotsHtml;
        }
    },

    nextColPage(grupKey) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const currentPage = Math.min(totalPages, Math.max(1, this._groupPages[grupKey] || 1));
        
        if (currentPage < totalPages) {
            this._groupPages[grupKey] = currentPage + 1;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    prevColPage(grupKey) {
        const currentPage = Math.max(1, this._groupPages[grupKey] || 1);
        if (currentPage > 1) {
            this._groupPages[grupKey] = currentPage - 1;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    goToColPage(grupKey, pageNum) {
        const capacity = this._getScreenCapacity();
        const gs = this._getGridSize(grupKey);
        const cols = gs.cols || 12;
        const totalPages = Math.max(1, Math.ceil(cols / capacity));
        const targetPage = Math.min(totalPages, Math.max(1, pageNum));

        if (this._groupPages[grupKey] !== targetPage) {
            this._groupPages[grupKey] = targetPage;
            this.updateGroupSlideUI(grupKey, true);
        }
    },

    toggleAutoSort(grupKey) {
        const key = 'map_autosort_' + grupKey;
        const current = localStorage.getItem(key) === 'true';
        localStorage.setItem(key, !current ? 'true' : 'false');
        if (window.Dashboard && window.Dashboard.lastData) {
            window.Dashboard._render(window.Dashboard.lastData, true);
        }
    },

    isNicSpeedDrop(speed) {
        // Cek preferensi user: jika deteksi dimatikan (misal pakai Cat 5 / 100Mbps), jangan tampilkan warning
        const isDetectionEnabled = localStorage.getItem('dashboard_nic_drop_detection') !== 'false';
        if (!isDetectionEnabled) return false;

        if (!speed || speed === '-' || speed === 'Unknown') return false;
        const s = String(speed).toLowerCase();
        let isGigabitOrMore = false;
        if (s.includes('gbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1.0;
        } else if (s.includes('mbps')) {
            const val = parseFloat(s.replace(/[^0-9.]/g, ''));
            isGigabitOrMore = !isNaN(val) && val >= 1000.0;
        }
        return !isGigabitOrMore;
    },

    renderCompactCard(pc) {
        const isKeyMismatch = pc.status_koneksi === 'api_key_mismatch' || pc.api_key_mismatch === true;
        const isActive = !isKeyMismatch && pc.status === 'terpakai';
        const sesi = pc.sesi_detail;
        const isAfk = isActive && sesi && (pc.is_afk || sesi.is_afk);
        const isLostConnection = !isKeyMismatch && isActive && (pc.status_koneksi === 'no_heartbeat' || pc.status_koneksi === 'offline');
        const isOnline = !isKeyMismatch && (pc.status_koneksi === 'online' || pc.online === true || isActive || pc.is_admin_mode);
        const isSpeedDrop = !isLostConnection && isOnline && this.isNicSpeedDrop(pc.nic_speed);
        const customColor = Dashboard.lastData?.grup_meta?.[pc.grup]?.warna || '#737373';

        let cardBgClass = 'bg-[#161616] hover:bg-[#1c1c1c]';
        let cardBorderClass = 'border';
        let cardOpacityClass = 'opacity-100';
        let statusIndicator = '○';
        let indicatorColorClass = 'text-neutral-500';

        let activeAppName = '';
        let timerStr = '';
        let memberName = '';

        // Persistent group border color for all cards
        let borderStyle = `border-color: ${customColor}80`;

        if (isKeyMismatch) {
            cardBgClass = 'bg-[#26092b]';
            cardBorderClass = 'border-2 border-fuchsia-500';
            statusIndicator = '[!]';
            indicatorColorClass = 'text-fuchsia-400';

            timerStr = 'KEY SALAH';
            activeAppName = '🔑 API KEY TIDAK COCOK';
            memberName = pc.ip_address || 'API Key Error';
            borderStyle = '';
        } else if (isLostConnection) {
            cardBgClass = 'bg-[#2a0b0b]';
            cardBorderClass = 'border-2 border-red-500';
            statusIndicator = '[!]';
            indicatorColorClass = 'text-red-500';

            timerStr = sesi ? Utils.formatMenit(sesi.sisa_menit) : '--:--';
            activeAppName = '⚠️ TERPUTUS';
            memberName = sesi ? (sesi.nama_guest || sesi.member_nama || 'Guest') : '';
            borderStyle = '';
        } else if (isActive && sesi) {
            if (isAfk) {
                statusIndicator = '●';
                indicatorColorClass = 'text-amber-400';
                cardBgClass = 'bg-[#1a1308] hover:bg-[#261c0c] border border-amber-500/40';

                if (sesi.sisa_menit !== null && sesi.sisa_menit !== undefined) {
                    timerStr = Utils.formatMenit(sesi.sisa_menit);
                } else {
                    timerStr = 'Unlimited';
                }
                memberName = sesi.nama_guest || sesi.member_nama || 'Guest';
                activeAppName = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
            } else if (sesi.tipe === 'admin') {
                const isSystem = pc.is_system_mode || pc.status === 'system' || (sesi.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi.member_nama || '').toUpperCase() === 'SYSTEM';
                if (isSystem) {
                    indicatorColorClass = 'text-indigo-400';
                    cardBgClass = 'bg-[#0f121d] hover:bg-[#151928] border-indigo-500/30';
                    timerStr = 'SYSTEM MODE';
                    memberName = 'SYSTEM';
                    activeAppName = '-';
                } else {
                    indicatorColorClass = 'text-amber-500';
                    cardBgClass = 'bg-[#18120a] hover:bg-[#241b0f]';
                    timerStr = 'ADMIN MODE';
                    memberName = sesi.member_nama || 'ADMIN';
                    activeAppName = '-';
                }
            } else {
                indicatorColorClass = 'text-emerald-400';
                if (sesi.sisa_menit !== null && sesi.sisa_menit !== undefined) {
                    timerStr = Utils.formatMenit(sesi.sisa_menit);
                } else {
                    timerStr = 'Unlimited';
                }
                memberName = sesi.nama_guest || sesi.member_nama || 'Guest';
                activeAppName = pc.active_window || '-';
            }
        } else if (pc.is_system_mode || pc.status === 'system') {
            statusIndicator = '●';
            indicatorColorClass = 'text-indigo-400';
            cardBgClass = 'bg-[#0f121d] hover:bg-[#151928] border-indigo-500/30';
            timerStr = 'SYSTEM';
            memberName = 'SYSTEM';
            activeAppName = '-';
        } else if (pc.is_admin_mode || pc.status === 'admin') {
            statusIndicator = '●';
            indicatorColorClass = 'text-amber-500';
            cardBgClass = 'bg-[#18120a] hover:bg-[#241b0f]';
            timerStr = 'ADMIN';
            memberName = pc.sesi_detail?.member_nama || pc.sesi_detail?.nama_guest || 'ADMIN';
            activeAppName = '-';
        } else if (pc.status_koneksi === 'online') {
            statusIndicator = '○';
            indicatorColorClass = 'text-neutral-400';
            cardBgClass = 'bg-[#1a1a1a] hover:bg-[#222]';
            timerStr = 'KOSONG';
            memberName = '-';
            activeAppName = '-';
        } else {
            cardOpacityClass = 'opacity-60';
            cardBgClass = 'bg-[#141414]';
            cardBorderClass = 'border border-dashed';
            statusIndicator = '○';
            indicatorColorClass = 'text-neutral-600';
            timerStr = 'OFFLINE';
            memberName = '-';
            activeAppName = '-';
        }

        // Jika PC online dan mengalami speed drop NIC (< 1 Gbps / 100M), aktifkan card solid oranye peringatan
        if (isSpeedDrop) {
            cardBgClass = 'bg-[#291404]';
            cardBorderClass = 'border-2 border-amber-500';
            borderStyle = '';
        }

        const isSystemCard = pc.is_system_mode || pc.status === 'system' || (sesi?.tipe === 'admin' && ((sesi.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi.member_nama || '').toUpperCase() === 'SYSTEM'));
        const isAdminCard = !isSystemCard && (pc.is_admin_mode || pc.status === 'admin' || sesi?.tipe === 'admin');

        const borderAttr = borderStyle ? `style="${borderStyle}"` : '';
        const timerColorClass = isKeyMismatch 
            ? 'text-fuchsia-400 font-bold'
            : (isAfk ? 'text-amber-400' : (isSystemCard ? 'text-indigo-400' : (isAdminCard ? 'text-amber-400' : (isActive && sesi && sesi.sisa_menit <= 5 ? 'text-red-400 font-bold' : 'text-emerald-300'))));
        // Tipografi dinamis yang fit dan proporsional untuk 8 kolom (lg), 10 kolom (xl), dan 12 kolom (2xl)
        const timerFontSizeClass = timerStr.length > 8 
            ? 'text-[10px] lg:text-[10px] xl:text-[11px] 2xl:text-xs' 
            : 'text-[11px] lg:text-xs xl:text-xs 2xl:text-sm';
            
        const kodeLen = (pc.kode || '').length;
        const kodeFontSizeClass = kodeLen > 8
            ? 'text-[9px] lg:text-[9.5px] xl:text-[10.5px] 2xl:text-xs tracking-tighter'
            : (kodeLen > 5
                ? 'text-[10px] lg:text-[11px] xl:text-xs 2xl:text-sm tracking-tight'
                : 'text-xs lg:text-xs xl:text-sm 2xl:text-base tracking-tight');

        const isSelected = window.DashboardSelection && window.DashboardSelection.isSelected(pc.id);
        const selectionClasses = isSelected ? 'ring-2 ring-indigo-500 border-indigo-400 bg-indigo-950/30' : '';

        // Row 2 styling: Solid Pill Badges untuk error / warning, teks biasa untuk status normal
        let row2Html = '';
        if (isKeyMismatch) {
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-fuchsia-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ API Key Client tidak cocok dengan Server! Cek config.ini pada PC ini.">🔑 KEY TIDAK COCOK</span></div>`;
        } else if (isLostConnection) {
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ TERPUTUS">⚠️ TERPUTUS</span></div>`;
        } else if (isSpeedDrop) {
            const displaySpeed = pc.nic_speed || '100 Mbps';
            const tooltipTitle = `⚠️ Kecepatan LAN Drop: ${displaySpeed} (Normal: 1 Gbps) | Proses: ${pc.active_window || '-'}`;
            row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="${tooltipTitle}">⚠️ LAN ${displaySpeed}</span></div>`;
        } else if (isActive && sesi && isAfk) {
            const afkText = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
            row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-amber-400 font-bold truncate mt-0.5" title="${afkText}">${afkText}</div>`;
        } else {
            row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-400 truncate mt-0.5" title="${activeAppName || '-'}">${activeAppName || '-'}</div>`;
        }

        const canDragMove = isActive && sesi && sesi.tipe !== 'admin' && (typeof Shift === 'undefined' || Shift.canOperate());
        const canDropHere = !isActive && !isKeyMismatch && pc.status === 'kosong';
        const dropAttrs = canDropHere
            ? `ondragover="CompactGrid._onCardDragOver(event, this)" ondragleave="CompactGrid._onCardDragLeave(this)" ondrop="CompactGrid._onCardDrop(event, this)"`
            : '';
        const dragAttrs = canDragMove
            ? `data-can-drag="1" draggable="false" title="Klik Kiri / Kanan: Menu | Tahan Klik + Tarik: Pilih Banyak PC | Alt + Tarik Card: Pindah PC" ondragstart="CompactGrid._onCardDragStart(event, ${sesi.id}, '${Utils.escapeHtml(pc.kode)}', '${Utils.escapeHtml(pc.grup || '')}', this)" ondragend="CompactGrid._onCardDragEnd()"`
            : `ondragstart="return false"`;
        const cursorClass = 'cursor-pointer';

        return `
            <div class="pc-card-item relative ${cardBorderClass} ${cardBgClass} ${cardOpacityClass} ${selectionClasses} rounded-xl p-2 lg:p-2 xl:p-2.5 2xl:p-3 ${cursorClass} transition-colors hover:border-neutral-500 flex flex-col justify-between text-left min-h-[96px] lg:min-h-[102px] xl:min-h-[108px] 2xl:min-h-[120px] h-auto w-full shadow-lg select-none" 
                 data-pc-id="${pc.id}"
                 data-pc-kode="${pc.kode}"
                 data-pc-grup="${pc.grup || ''}"
                 data-pos-x="${pc.pos_x !== undefined && pc.pos_x !== null ? pc.pos_x : -1}"
                 data-pos-y="${pc.pos_y !== undefined && pc.pos_y !== null ? pc.pos_y : -1}"
                 ${borderAttr}
                 ${dropAttrs}
                 ${dragAttrs}
                 onmousedown="event.button === 0 && window.DashboardSelection && DashboardSelection.handleCardMouseDown(event, ${pc.id})"
                 onclick="event.preventDefault(); event.stopPropagation(); (window.DashboardSelection ? DashboardSelection.handleCardClick(event, ${pc.id}) : Dashboard.showContextMenu(event, ${pc.id}))"
                 oncontextmenu="event.preventDefault(); event.stopPropagation(); (window.DashboardSelection ? DashboardSelection.handleCardContextMenu(event, ${pc.id}) : Dashboard.showContextMenu(event, ${pc.id}))">
                
                <!-- Row 1: Kode PC - Inline Selection Checkmark - Status DOT (Lebar leluasa tanpa badge pendesak) -->
                <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-0.5 min-w-0 flex-1">
                        <span class="selection-check-badge text-indigo-400 font-black text-[10px] lg:text-xs xl:text-xs 2xl:text-sm shrink-0 mr-0.5 ${isSelected ? '' : 'hidden'}">✓</span>
                        <span class="pc-card-kode ${kodeFontSizeClass} font-black text-neutral-100 whitespace-nowrap overflow-visible flex-1 leading-none" title="${pc.kode}">${pc.kode}</span>
                    </div>
                    <span class="pc-card-dot w-2 h-2 xl:w-2.5 xl:h-2.5 rounded-full ${indicatorColorClass} shrink-0 bg-current"></span>
                </div>
                <!-- Row 2: Aplikasi / Active Window / Status AFK & Terputus -->
                <div class="pc-card-row2">${row2Html}</div>
                <!-- Row 3: Timer -->
                <div class="pc-card-timer ${timerFontSizeClass} font-black font-mono ${timerColorClass} mt-0.5">
                    ${timerStr}
                </div>
                <!-- Row 4: Nama Member / Guest -->
                <div class="pc-card-user text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-300 truncate font-bold mt-0.5" title="${memberName}">
                    ${memberName}
                </div>
            </div>
        `;
    },

    _onCardDragStart(event, sesiId, pcKode, grup, cardEl) {
        if (window.DashboardSelection) DashboardSelection.isMouseDown = false;
        Dashboard._dragSource = { sesiId, pcKode, grup };
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', pcKode);
            if (cardEl && event.dataTransfer.setDragImage) {
                event.dataTransfer.setDragImage(cardEl, 24, 24);
            }
        }
    },

    _onCardDragOver(event, cardEl) {
        const src = Dashboard._dragSource;
        if (!src || !cardEl) return;
        const targetGrup = cardEl.dataset.pcGrup || '';
        if (targetGrup === src.grup) {
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
            cardEl.classList.add('ring-2', 'ring-emerald-400');
        }
    },

    _onCardDragLeave(cardEl) {
        if (cardEl) cardEl.classList.remove('ring-2', 'ring-emerald-400');
    },

    _onCardDrop(event, cardEl) {
        if (cardEl) cardEl.classList.remove('ring-2', 'ring-emerald-400');
        const src = Dashboard._dragSource;
        Dashboard._dragSource = null;
        if (!src || !cardEl) return;
        const targetGrup = cardEl.dataset.pcGrup || '';
        const targetKode = cardEl.dataset.pcKode || '';
        if (targetGrup !== src.grup) {
            Toast.error('Pindah PC hanya bisa dalam satu grup zona yang sama');
            return;
        }
        event.preventDefault();
        Dashboard.confirmDragPindah(src.sesiId, src.pcKode, targetKode);
    },

    _onCardDragEnd() {
        Dashboard._dragSource = null;
        document.querySelectorAll('.pc-card-item').forEach(el => {
            el.classList.remove('ring-2', 'ring-emerald-400', 'cursor-grab', 'active:cursor-grabbing');
            if (el.dataset.canDrag === '1') el.draggable = false;
        });
    },

    syncLiveCards(data) {
        if (!data || !data.pc_list || !Array.isArray(data.pc_list)) return;
        const allCards = document.querySelectorAll('.pc-card-item');
        if (!allCards || allCards.length === 0) {
            this.render(data);
            return;
        }

        data.pc_list.forEach(pc => {
            const cardEl = document.querySelector(`.pc-card-item[data-pc-id="${pc.id}"]`);
            if (!cardEl) return;

            const isKeyMismatch = pc.status_koneksi === 'api_key_mismatch' || pc.api_key_mismatch === true;
            const isActive = !isKeyMismatch && pc.status === 'terpakai';
            const sesi = pc.sesi_detail;
            const isAfk = isActive && sesi && (pc.is_afk || sesi.is_afk);
            const isLostConnection = !isKeyMismatch && isActive && (pc.status_koneksi === 'no_heartbeat' || pc.status_koneksi === 'offline');
            const isOnline = !isKeyMismatch && (pc.status_koneksi === 'online' || pc.online === true || isActive || pc.is_admin_mode);
            const isSpeedDrop = !isLostConnection && isOnline && this.isNicSpeedDrop(pc.nic_speed);
            const customColor = Dashboard.lastData?.grup_meta?.[pc.grup]?.warna || '#737373';

            let cardBgClass = 'bg-[#161616] hover:bg-[#1c1c1c]';
            let cardBorderClass = 'border';
            let cardOpacityClass = 'opacity-100';
            let indicatorColorClass = 'text-neutral-500';

            let activeAppName = '';
            let timerStr = '';
            let memberName = '';
            let borderStyle = `border-color: ${customColor}80`;

            if (isKeyMismatch) {
                cardBgClass = 'bg-[#26092b]';
                cardBorderClass = 'border-2 border-fuchsia-500';
                indicatorColorClass = 'text-fuchsia-400';
                timerStr = 'KEY SALAH';
                activeAppName = '🔑 API KEY TIDAK COCOK';
                memberName = pc.ip_address || 'API Key Error';
                borderStyle = '';
            } else if (isLostConnection) {
                cardBgClass = 'bg-[#2a0b0b]';
                cardBorderClass = 'border-2 border-red-500';
                indicatorColorClass = 'text-red-500';
                timerStr = sesi ? Utils.formatMenit(sesi.sisa_menit) : '--:--';
                activeAppName = '⚠️ TERPUTUS';
                memberName = sesi ? (sesi.nama_guest || sesi.member_nama || 'Guest') : '';
                borderStyle = '';
            } else if (isActive && sesi) {
                if (isAfk) {
                    indicatorColorClass = 'text-amber-400';
                    cardBgClass = 'bg-[#1a1308] hover:bg-[#261c0c] border border-amber-500/40';
                    timerStr = (sesi.sisa_menit !== null && sesi.sisa_menit !== undefined) ? Utils.formatMenit(sesi.sisa_menit) : 'Unlimited';
                    memberName = sesi.nama_guest || sesi.member_nama || 'Guest';
                    activeAppName = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
                } else if (sesi.tipe === 'admin') {
                    const isSystem = pc.is_system_mode || pc.status === 'system' || (sesi.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi.member_nama || '').toUpperCase() === 'SYSTEM';
                    if (isSystem) {
                        indicatorColorClass = 'text-indigo-400';
                        cardBgClass = 'bg-[#0f121d] hover:bg-[#151928] border-indigo-500/30';
                        timerStr = 'SYSTEM MODE';
                        memberName = 'SYSTEM';
                        activeAppName = '-';
                    } else {
                        indicatorColorClass = 'text-amber-500';
                        cardBgClass = 'bg-[#18120a] hover:bg-[#241b0f]';
                        timerStr = 'ADMIN MODE';
                        memberName = sesi.member_nama || 'ADMIN';
                        activeAppName = '-';
                    }
                } else {
                    indicatorColorClass = 'text-emerald-400';
                    timerStr = (sesi.sisa_menit !== null && sesi.sisa_menit !== undefined) ? Utils.formatMenit(sesi.sisa_menit) : 'Unlimited';
                    memberName = sesi.nama_guest || sesi.member_nama || 'Guest';
                    activeAppName = pc.active_window || '-';
                }
            } else if (pc.is_system_mode || pc.status === 'system') {
                indicatorColorClass = 'text-indigo-400';
                cardBgClass = 'bg-[#0f121d] hover:bg-[#151928] border-indigo-500/30';
                timerStr = 'SYSTEM';
                memberName = 'SYSTEM';
                activeAppName = '-';
            } else if (pc.is_admin_mode || pc.status === 'admin') {
                indicatorColorClass = 'text-amber-500';
                cardBgClass = 'bg-[#18120a] hover:bg-[#241b0f]';
                timerStr = 'ADMIN';
                memberName = pc.sesi_detail?.member_nama || pc.sesi_detail?.nama_guest || 'ADMIN';
                activeAppName = '-';
            } else if (pc.status_koneksi === 'online') {
                indicatorColorClass = 'text-neutral-400';
                cardBgClass = 'bg-[#1a1a1a] hover:bg-[#222]';
                timerStr = 'KOSONG';
                memberName = '-';
                activeAppName = '-';
            } else {
                cardOpacityClass = 'opacity-60';
                cardBgClass = 'bg-[#141414]';
                cardBorderClass = 'border border-dashed';
                indicatorColorClass = 'text-neutral-600';
                timerStr = 'OFFLINE';
                memberName = '-';
                activeAppName = '-';
            }

            if (isSpeedDrop) {
                cardBgClass = 'bg-[#291404]';
                cardBorderClass = 'border-2 border-amber-500';
                borderStyle = '';
            }

            const isSystemCard = pc.is_system_mode || pc.status === 'system' || (sesi?.tipe === 'admin' && ((sesi.nama_guest || '').toUpperCase() === 'SYSTEM' || (sesi.member_nama || '').toUpperCase() === 'SYSTEM'));
            const isAdminCard = !isSystemCard && (pc.is_admin_mode || pc.status === 'admin' || sesi?.tipe === 'admin');
            const timerColorClass = isKeyMismatch 
                ? 'text-fuchsia-400 font-bold'
                : (isAfk ? 'text-amber-400' : (isSystemCard ? 'text-indigo-400' : (isAdminCard ? 'text-amber-400' : (isActive && sesi && sesi.sisa_menit <= 5 ? 'text-red-400 font-bold' : 'text-emerald-300'))));
            const timerFontSizeClass = timerStr.length > 8 ? 'text-[10px] lg:text-[10px] xl:text-[11px] 2xl:text-xs' : 'text-[11px] lg:text-xs xl:text-xs 2xl:text-sm';

            let row2Html = '';
            if (isKeyMismatch) {
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-fuchsia-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ API Key Client tidak cocok dengan Server! Cek config.ini pada PC ini.">🔑 KEY TIDAK COCOK</span></div>`;
            } else if (isLostConnection) {
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ TERPUTUS">⚠️ TERPUTUS</span></div>`;
            } else if (isSpeedDrop) {
                const displaySpeed = pc.nic_speed || '100 Mbps';
                const tooltipTitle = `⚠️ Kecepatan LAN Drop: ${displaySpeed} (Normal: 1 Gbps) | Proses: ${pc.active_window || '-'}`;
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="${tooltipTitle}">⚠️ LAN ${displaySpeed}</span></div>`;
            } else if (isActive && sesi && isAfk) {
                const afkText = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
                row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-amber-400 font-bold truncate mt-0.5" title="${afkText}">${afkText}</div>`;
            } else {
                row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-400 truncate mt-0.5" title="${activeAppName || '-'}">${activeAppName || '-'}</div>`;
            }

            // 1. Timer dirty check
            const timerEl = cardEl.querySelector('.pc-card-timer');
            if (timerEl) {
                if (timerEl.textContent.trim() !== timerStr) timerEl.textContent = timerStr;
                const targetTimerClass = `pc-card-timer ${timerFontSizeClass} font-black font-mono ${timerColorClass} mt-0.5`;
                if (timerEl.className !== targetTimerClass) timerEl.className = targetTimerClass;
            }

            // 2. Row 2 content dirty check
            const row2El = cardEl.querySelector('.pc-card-row2');
            if (row2El) {
                if (cardEl._lastRow2Html !== row2Html) {
                    row2El.innerHTML = row2Html;
                    cardEl._lastRow2Html = row2Html;
                }
            }

            // 3. User dirty check
            const userEl = cardEl.querySelector('.pc-card-user');
            if (userEl) {
                if (userEl.textContent.trim() !== memberName) {
                    userEl.textContent = memberName;
                    userEl.title = memberName;
                }
            }

            // 4. Status dot dirty check
            const dotEl = cardEl.querySelector('.pc-card-dot');
            if (dotEl) {
                const targetDotClass = `pc-card-dot w-2 h-2 xl:w-2.5 xl:h-2.5 rounded-full ${indicatorColorClass} shrink-0 bg-current`;
                if (dotEl.className !== targetDotClass) dotEl.className = targetDotClass;
            }

            // 5. Card container class dirty check
            const isSelected = window.DashboardSelection && window.DashboardSelection.isSelected(pc.id);
            const selectionClasses = isSelected ? 'ring-2 ring-indigo-500 border-indigo-400 bg-indigo-950/30' : '';
            const targetClassName = `pc-card-item relative ${cardBorderClass} ${cardBgClass} ${cardOpacityClass} ${selectionClasses} rounded-xl p-2 lg:p-2 xl:p-2.5 2xl:p-3 cursor-pointer transition-colors hover:border-neutral-500 flex flex-col justify-between text-left min-h-[96px] lg:min-h-[102px] xl:min-h-[108px] 2xl:min-h-[120px] h-auto w-full shadow-lg select-none`;
            if (cardEl.className !== targetClassName) {
                cardEl.className = targetClassName;
            }

            // 6. Border color dirty check
            const targetBorderColor = borderStyle ? `${customColor}80` : '';
            if (cardEl.style.borderColor !== targetBorderColor) {
                cardEl.style.borderColor = targetBorderColor;
            }
        });
    },

};

window.CompactGrid = CompactGrid;

// Scale grid on window resize
window.addEventListener('resize', () => {
    if (window.CompactGrid && typeof window.CompactGrid.adjustGridScale === 'function') {
        window.CompactGrid.adjustGridScale();
    }
});

;(function() {
    if (window._boundAltDragToggle) return;
    window._boundAltDragToggle = true;
    const setAltDrag = (on) => {
        document.querySelectorAll('.pc-card-item[data-can-drag="1"]').forEach(el => {
            el.draggable = on;
            el.classList.toggle('cursor-grab', on);
            el.classList.toggle('active:cursor-grabbing', on);
        });
    };
    window.addEventListener('keydown', (e) => { if (e.key === 'Alt') setAltDrag(true); });
    window.addEventListener('keyup', (e) => { if (e.key === 'Alt') setAltDrag(false); });
    window.addEventListener('blur', () => setAltDrag(false));
})();
