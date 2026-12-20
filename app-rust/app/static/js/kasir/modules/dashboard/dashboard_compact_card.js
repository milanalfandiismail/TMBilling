// app/static/js/kasir/modules/dashboard/dashboard_compact_card.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    Object.assign(parts, {
    renderCompactCard(pc) {
        const isKeyMismatch = pc.status_koneksi === 'api_key_mismatch' || pc.api_key_mismatch === true;
        const isActive = !isKeyMismatch && pc.status === 'terpakai';
        const sesi = pc.sesi_detail;
        const isAfk = isActive && sesi && (pc.is_afk || sesi.is_afk);
        const sisaDetik = Utils.sisaDetikSesi(sesi);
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

            timerStr = sesi ? Utils.formatSisaDetik(sisaDetik) : '--:--';
            activeAppName = '⚠️ TERPUTUS';
            memberName = sesi ? (sesi.nama_guest || sesi.member_nama || 'Guest') : '';
            borderStyle = '';
        } else if (isActive && sesi) {
            if (isAfk) {
                statusIndicator = '●';
                indicatorColorClass = 'text-amber-400';
                cardBgClass = 'bg-[#1a1308] hover:bg-[#261c0c] border border-amber-500/40';

                if (sisaDetik !== null && sisaDetik !== undefined) {
                    timerStr = Utils.formatSisaDetik(sisaDetik);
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
                if (sisaDetik !== null && sisaDetik !== undefined) {
                    timerStr = Utils.formatSisaDetik(sisaDetik);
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
            : (isAfk ? 'text-amber-400' : (isSystemCard ? 'text-indigo-400' : (isAdminCard ? 'text-amber-400' : (isActive && sesi && sisaDetik !== null && sisaDetik !== undefined && sisaDetik <= 300 ? 'text-red-400 font-bold' : 'text-emerald-300'))));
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

        const row2Html = parts._cardRow2Html(pc, {
            isKeyMismatch, isLostConnection, isSpeedDrop, isActive, sesi, isAfk, activeAppName
        });

        const canDragMove = isActive && sesi && sesi.tipe !== 'admin' && (typeof Shift === 'undefined' || Shift.canOperate());
        const canDropHere = !isActive && !isKeyMismatch && pc.status === 'kosong';
        const dropAttrs = canDropHere
            ? `data-on-dragover="CompactGrid._onCardDragOver" data-on-dragover-args="[event, this]" data-on-dragleave="CompactGrid._onCardDragLeave" data-on-dragleave-args="[this]" data-on-drop="CompactGrid._onCardDrop" data-on-drop-args="[event, this]"`
            : '';
        const dragAttrs = canDragMove
            ? `data-can-drag="1" draggable="false" title="Klik Kiri / Kanan: Menu | Tahan Klik + Tarik: Pilih Banyak PC | Alt + Tarik Card: Pindah PC" data-on-dragstart="CompactGrid._onCardDragStart" data-on-dragstart-args="[event, ${sesi.id}, '${Utils.escapeHtml(pc.kode)}', '${Utils.escapeHtml(pc.grup || '')}', this]" data-on-dragend="CompactGrid._onCardDragEnd"`
            : '';
        const cursorClass = 'cursor-pointer';

        return `
            <div class="pc-card-item relative ${cardBorderClass} ${cardBgClass} ${cardOpacityClass} ${selectionClasses} rounded-xl p-2 lg:p-2 xl:p-2.5 2xl:p-3 ${cursorClass} transition-colors hover:border-neutral-500 flex flex-col justify-between text-left min-h-[96px] lg:min-h-[102px] xl:min-h-[108px] 2xl:min-h-[120px] h-auto w-full shadow-lg select-none" 
                 data-pc-id="${pc.id}"
                 data-pc-kode="${Utils.escapeHtml(pc.kode)}"
                 data-pc-grup="${Utils.escapeHtml(pc.grup || '')}"
                 data-pos-x="${pc.pos_x !== undefined && pc.pos_x !== null ? pc.pos_x : -1}"
                 data-pos-y="${pc.pos_y !== undefined && pc.pos_y !== null ? pc.pos_y : -1}"
                 ${borderAttr}
                 ${dropAttrs}
                 ${dragAttrs}
                 data-on-mousedown="CompactGrid._cardDown" data-on-mousedown-args="[event, ${pc.id}]"
                  data-on-click="CompactGrid._cardClick" data-on-click-args="[event, ${pc.id}]" data-on-click-stop data-on-click-prevent
                 data-on-contextmenu="CompactGrid._cardContext" data-on-contextmenu-args="[event, ${pc.id}]" data-on-contextmenu-prevent data-on-contextmenu-stop>
                
                <!-- Row 1: Kode PC - Inline Selection Checkmark - Status DOT (Lebar leluasa tanpa badge pendesak) -->
                <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-0.5 min-w-0 flex-1">
                        <span class="selection-check-badge text-indigo-400 font-black text-[10px] lg:text-xs xl:text-xs 2xl:text-sm shrink-0 mr-0.5 ${isSelected ? '' : 'hidden'}">✓</span>
                        <span class="pc-card-kode ${kodeFontSizeClass} font-black text-neutral-100 whitespace-nowrap overflow-visible flex-1 leading-none" title="${Utils.escapeHtml(pc.kode)}">${Utils.escapeHtml(pc.kode)}</span>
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
                <div class="pc-card-user text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-300 truncate font-bold mt-0.5" title="${Utils.escapeHtml(memberName)}">
                    ${Utils.escapeHtml(memberName)}
                </div>
            </div>
        `;
    },
    });
})();
