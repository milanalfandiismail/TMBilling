// app/static/js/kasir/modules/dashboard/dashboard_compact_sync.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    Object.assign(parts, {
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
            const sisaDetik = Utils.sisaDetikSesi(sesi);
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
                timerStr = sesi ? Utils.formatSisaDetik(sisaDetik) : '--:--';
                activeAppName = '⚠️ TERPUTUS';
                memberName = sesi ? (sesi.nama_guest || sesi.member_nama || 'Guest') : '';
                borderStyle = '';
            } else if (isActive && sesi) {
                if (isAfk) {
                    indicatorColorClass = 'text-amber-400';
                    cardBgClass = 'bg-[#1a1308] hover:bg-[#261c0c] border border-amber-500/40';
                    timerStr = (sisaDetik !== null && sisaDetik !== undefined) ? Utils.formatSisaDetik(sisaDetik) : 'Unlimited';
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
                    timerStr = (sisaDetik !== null && sisaDetik !== undefined) ? Utils.formatSisaDetik(sisaDetik) : 'Unlimited';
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
                : (isAfk ? 'text-amber-400' : (isSystemCard ? 'text-indigo-400' : (isAdminCard ? 'text-amber-400' : (isActive && sesi && sisaDetik !== null && sisaDetik !== undefined && sisaDetik <= 300 ? 'text-red-400 font-bold' : 'text-emerald-300'))));
            const timerFontSizeClass = timerStr.length > 8 ? 'text-[10px] lg:text-[10px] xl:text-[11px] 2xl:text-xs' : 'text-[11px] lg:text-xs xl:text-xs 2xl:text-sm';

            let row2Html = '';
            if (isKeyMismatch) {
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-fuchsia-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ API Key Client tidak cocok dengan Server! Cek config.ini pada PC ini.">🔑 KEY TIDAK COCOK</span></div>`;
            } else if (isLostConnection) {
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="⚠️ TERPUTUS">⚠️ TERPUTUS</span></div>`;
            } else if (isSpeedDrop) {
                const displaySpeed = pc.nic_speed || '100 Mbps';
                const tooltipTitle = `⚠️ Kecepatan LAN Drop: ${displaySpeed} (Normal: 1 Gbps) | Proses: ${pc.active_window || '-'}`;
                row2Html = `<div class="mt-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs tracking-wider" title="${Utils.escapeHtml(tooltipTitle)}">⚠️ LAN ${Utils.escapeHtml(displaySpeed)}</span></div>`;
            } else if (isActive && sesi && isAfk) {
                const afkText = pc.active_window ? `🔒 ${pc.active_window}` : '🔒 AFK / Istirahat';
                row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-amber-400 font-bold truncate mt-0.5" title="${Utils.escapeHtml(afkText)}">${Utils.escapeHtml(afkText)}</div>`;
            } else {
                row2Html = `<div class="text-[9px] lg:text-[10px] xl:text-[11px] 2xl:text-xs text-neutral-400 truncate mt-0.5" title="${Utils.escapeHtml(activeAppName || '-')}">${Utils.escapeHtml(activeAppName || '-')}</div>`;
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
    });
})();
