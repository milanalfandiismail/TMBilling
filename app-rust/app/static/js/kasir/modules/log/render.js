(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.log = ns.log || {};
    Object.assign(ns.log, {
    render() {
        const tbody = document.getElementById('log-rows');
        if (!tbody) return;

        const isMobile = window.innerWidth < 768;
        const total = this.filteredLogs.length;
        const totalPages = Math.ceil(total / this.perPage) || 1;
        this.currentPage = Math.max(1, Math.min(this.currentPage, totalPages));

        if (total === 0) {
            // xss-reviewed: hanya angka dan kelas CSS dari state internal
            tbody.innerHTML = `
                <tr>
                    <td colspan="${isMobile ? 3 : 8}" class="text-center py-8 text-neutral-500 text-xs sm:text-sm">
                        Tidak ada catatan log yang cocok dengan filter
                    </td>
                </tr>`;
            this.updatePagination(0, 0, 0, 1);
            return;
        }

        const startIndex = (this.currentPage - 1) * this.perPage;
        const endIndex = Math.min(startIndex + this.perPage, total);
        const pageLogs = this.filteredLogs.slice(startIndex, endIndex);

        tbody.innerHTML = pageLogs.map((log, idx) => {
            const globalIndex = startIndex + idx;
            const cat = (log.category || '').toUpperCase();
            const act = (log.action || '').toUpperCase();

            // Badge kategori: dasar netral, aksen hanya pada teks
            let catBadge = 'bg-[#171717] text-neutral-300 border-[#262626]';
            if (cat === 'AUTHENTICATION' || cat === 'USER_ACCOUNT' || cat === 'AUTHORIZATION_SECURITY') catBadge = 'bg-[#171717] text-sky-400 border-[#262626]';
            else if (cat === 'PAYMENT_BILLING' || cat === 'TRANSACTION' || cat === 'SESI_BILLING' || cat === 'DATA_CATALOG') catBadge = 'bg-[#171717] text-emerald-400 border-[#262626]';
            else if (cat === 'ERROR_FAILURE' || act.includes('ERROR') || act.includes('GAGAL')) catBadge = 'bg-[#171717] text-red-400 border-[#262626]';

            // Split timestamp into time and date parts for clean multi-line display
            let datePart = '-';
            let timePart = '-';
            if (log.timestamp) {
                const parts = log.timestamp.split(' ');
                datePart = parts[0] || '';
                timePart = parts[1] || '';
            }

            if (isMobile) {
                // ===== MOBILE (< 768px): 3 Kolom Fluid (0px Horizontal Overflow) =====
                const compactTime = (log.timestamp || '').replace(/^20\d\d-/, '');
                return `
                    <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs">
                        <!-- Kolom 1: Waktu & Operator (33%) -->
                        <td class="px-2 py-1.5 align-middle overflow-hidden">
                            <div class="font-mono text-neutral-300 text-[10px] leading-tight">${Utils.escapeHtml(compactTime)}</div>
                            <div class="mt-0.5 truncate max-w-[90px]">
                                <span class="px-1.5 py-0.2 rounded bg-neutral-900 border border-neutral-700 font-mono text-[9px] text-neutral-300 font-semibold inline-block truncate">${Utils.escapeHtml(log.user || 'system')}</span>
                            </div>
                        </td>
                        <!-- Kolom 2: Aksi & Keterangan (52%) -->
                        <td class="px-2 py-1.5 align-middle min-w-0 overflow-hidden">
                            <div class="font-bold text-neutral-200 text-[10px] truncate leading-tight">${Utils.escapeHtml(log.action || '-')}</div>
                            <div class="text-[9px] text-neutral-400 truncate mt-0.5 leading-tight" title="${Utils.escapeHtml(log.detail || '-')}">
                                ${Utils.escapeHtml(log.detail || '-')}
                            </div>
                        </td>
                        <!-- Kolom 3: Tombol Detail (15%) -->
                        <td class="px-1.5 py-1.5 text-center align-middle overflow-hidden">
                            <button  data-on-click="Log.openDetail" data-on-click-args='${JSON.stringify([globalIndex]).split("'").join("&#39;")}' title="Lihat Detail Log"
                                class="px-2 py-1 rounded bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-[9.5px] font-semibold transition-colors">
                                Detail
                            </button>
                        </td>
                    </tr>
                `;
            }

            // ===== DESKTOP / TABLET (>= 768px): 8 Kolom Lengkap Proporsional Anti-Overlap =====
            return `
                <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs lg:text-[10px] xl:text-xs 2xl:text-sm">
                    <!-- 1. No -->
                    <td class="px-2 py-1.5 font-mono text-neutral-600 text-[10px] lg:text-[9px] xl:text-xs text-center overflow-hidden">
                        #${String(globalIndex + 1).padStart(3, '0')}
                    </td>
                    <!-- 2. Waktu (Multi-line: Jam & Tanggal) -->
                    <td class="px-2 py-1.5 overflow-hidden">
                        <div class="font-mono text-neutral-200 text-[11px] lg:text-[10px] xl:text-xs leading-tight whitespace-nowrap">${Utils.escapeHtml(timePart)}</div>
                        <div class="font-mono text-neutral-500 text-[9.5px] lg:text-[8.5px] xl:text-[10px] leading-tight whitespace-nowrap">${Utils.escapeHtml(datePart)}</div>
                    </td>
                    <!-- 3. Operator -->
                    <td class="px-2 py-1.5 overflow-hidden text-center">
                        <span class="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 font-mono text-[10px] lg:text-[9px] xl:text-xs text-neutral-200 truncate inline-block max-w-full" title="${Utils.escapeHtml(log.user || 'system')}">
                            ${Utils.escapeHtml(log.user || 'system')}
                        </span>
                    </td>
                    <!-- 4. Kategori -->
                    <td class="px-2 py-1.5 overflow-hidden text-center">
                        <span class="log-category-badge px-2 py-0.5 rounded text-[9px] sm:text-[10px] lg:text-[9px] xl:text-xs font-semibold border truncate inline-block max-w-full ${catBadge}" title="${Utils.escapeHtml(log.category || 'SYSTEM')}">
                            ${Utils.escapeHtml(log.category || 'SYSTEM')}
                        </span>
                    </td>
                    <!-- 5. Aksi (Multi-line break-words) -->
                    <td class="px-2 py-1.5 overflow-hidden">
                        <span class="font-bold text-neutral-200 text-[10px] lg:text-[9.5px] xl:text-xs leading-tight block break-words" title="${Utils.escapeHtml(log.action || '-')}">
                            ${Utils.escapeHtml(log.action || '-')}
                        </span>
                    </td>
                    <!-- 6. Keterangan / Detail (Truncate with max-w-full) -->
                    <td class="px-2.5 py-1.5 overflow-hidden">
                        <div class="text-neutral-300 text-[10px] lg:text-[9.5px] xl:text-xs truncate block max-w-full" title="${Utils.escapeHtml(log.detail || '-')}">
                            ${Utils.escapeHtml(log.detail || '-')}
                        </div>
                    </td>
                    <!-- 7. IP Address -->
                    <td class="px-2 py-1.5 font-mono text-[10px] lg:text-[9px] xl:text-xs text-neutral-400 overflow-hidden truncate">
                        ${Utils.escapeHtml(log.ip_address || '-')}
                    </td>
                    <!-- 8. Tombol Detail -->
                    <td class="px-1.5 py-1.5 text-center whitespace-nowrap overflow-hidden">
                        <button  data-on-click="Log.openDetail" data-on-click-args='${JSON.stringify([globalIndex]).split("'").join("&#39;")}' title="Lihat Metadata & Detail JSON"
                            class="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 hover:text-white text-[9px] sm:text-[10px] lg:text-[9px] xl:text-xs font-semibold transition-colors">
                            Detail
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        this.updatePagination(startIndex + 1, endIndex, total, totalPages);
    },

    updatePagination(start, end, total, totalPages) {
        const infoEl = document.getElementById('log-page-info');
        const currEl = document.getElementById('log-page-current');
        const prevBtn = document.getElementById('btn-log-prev');
        const nextBtn = document.getElementById('btn-log-next');

        if (infoEl) {
            infoEl.textContent = total > 0 ? `Menampilkan ${start} - ${end} dari ${total} log` : 'Menampilkan 0 log';
        }
        if (currEl) {
            currEl.textContent = `${this.currentPage} / ${totalPages}`;
        }
        if (prevBtn) {
            prevBtn.disabled = this.currentPage <= 1;
        }
        if (nextBtn) {
            nextBtn.disabled = this.currentPage >= totalPages;
        }
    },

    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.render();
        }
    },

    nextPage() {
        const totalPages = Math.ceil(this.filteredLogs.length / this.perPage) || 1;
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.render();
        }
    },
    });
})();
