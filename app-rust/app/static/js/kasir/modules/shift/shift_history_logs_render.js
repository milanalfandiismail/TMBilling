(function () {
    const ns = window.__TM_ShiftHistory || (window.__TM_ShiftHistory = {});
    ns.logsRender = {
    renderUserLogsPagination(totalCount) {
        const paginationContainer = document.getElementById('user-logs-pagination');
        const pageInfo = document.getElementById('user-logs-page-info');
        const prevBtn = document.getElementById('user-logs-prev-btn');
        const nextBtn = document.getElementById('user-logs-next-btn');

        if (!paginationContainer) return;

        if (totalCount === 0) {
            paginationContainer.classList.add('hidden');
            return;
        }

        paginationContainer.classList.remove('hidden');
        paginationContainer.classList.add('flex');

        const startIdx = (this.userLogsCurrentPage - 1) * this.userLogsPerPage + 1;
        const endIdx = Math.min(this.userLogsCurrentPage * this.userLogsPerPage, totalCount);

        if (pageInfo) {
            pageInfo.innerHTML = `Menampilkan <span class="font-bold text-neutral-200">${Number(startIdx)}</span> - <span class="font-bold text-neutral-200">${Number(endIdx)}</span> dari <span class="font-bold text-neutral-200">${Number(totalCount)}</span> log`;
        }

        if (prevBtn) {
            prevBtn.disabled = this.userLogsCurrentPage <= 1;
        }
        if (nextBtn) {
            nextBtn.disabled = this.userLogsCurrentPage >= this.userLogsTotalPages;
        }
    },

    prevUserLogsPage() {
        if (this.userLogsCurrentPage > 1) {
            this.userLogsCurrentPage--;
            this.renderUserLogsTable();
        }
    },

    nextUserLogsPage() {
        if (this.userLogsCurrentPage < this.userLogsTotalPages) {
            this.userLogsCurrentPage++;
            this.renderUserLogsTable();
        }
    },

    openUserLogDetail(index) {
        const log = this._lastStaffLogs ? this._lastStaffLogs[index] : null;
        if (!log) return;

        const modal = document.getElementById('modal-user-logs-detail');
        if (!modal) return;

        const elUser = document.getElementById('user-logs-detail-user');
        const elAction = document.getElementById('user-logs-detail-action');
        const elIp = document.getElementById('user-logs-detail-ip');
        const elTime = document.getElementById('user-logs-detail-time');
        const elDesc = document.getElementById('user-logs-detail-desc');

        if (elUser) elUser.innerText = log.user || 'system';
        if (elAction) {
            elAction.innerText = log.action || '-';
            const act = (log.action || '').toUpperCase();
            let badgeClass = 'bg-neutral-800 text-neutral-300 border border-neutral-700';
            if (act.includes('BUKA')) badgeClass = 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60';
            else if (act.includes('TUTUP')) badgeClass = 'bg-blue-950/80 text-blue-400 border border-blue-800/60';
            else if (act.includes('FORCE_CLOSE') || act.includes('GAGAL') || act.includes('HAPUS') || act.includes('DELETE') || act.includes('CLEAR')) badgeClass = 'bg-red-950/80 text-red-400 border border-red-800/60';
            else if (act.includes('KUOTA') || act.includes('UPDATE')) badgeClass = 'bg-purple-950/80 text-purple-400 border border-purple-800/60';
            else if (act.includes('LOGIN')) badgeClass = 'bg-amber-950/80 text-amber-400 border border-amber-800/60';
            elAction.className = `px-2 py-0.5 rounded text-[10px] 2xl:text-xs font-bold uppercase tracking-wider ${badgeClass}`;
        }
        if (elIp) elIp.innerText = log.ip_address || '-';
        if (elTime) elTime.innerText = log.timestamp || '-';
        if (elDesc) elDesc.innerText = log.detail || '-';

        modal.classList.remove('hidden');
    },

    closeUserLogDetail() {
        const modal = document.getElementById('modal-user-logs-detail');
        if (modal) modal.classList.add('hidden');
    },

    renderUserLogsTable() {
        const container = document.getElementById('user-logs-rows');
        if (!container) return;

        const staffLogs = this._lastStaffLogs || [];
        this.userLogsTotalPages = Math.ceil(staffLogs.length / this.userLogsPerPage) || 1;
        this.userLogsCurrentPage = Math.max(1, Math.min(this.userLogsCurrentPage, this.userLogsTotalPages));

        if (staffLogs.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-6 text-neutral-500 text-xs">
                        Tidak ada log aktivitas staff yang cocok dengan filter
                    </td>
                </tr>
            `;
            this.renderUserLogsPagination(0);
            return;
        }

        const startIndex = (this.userLogsCurrentPage - 1) * this.userLogsPerPage;
        const pageLogs = staffLogs.slice(startIndex, startIndex + this.userLogsPerPage);

        container.innerHTML = pageLogs.map((log, idx) => {
            const globalIndex = startIndex + idx;
            const act = (log.action || '').toUpperCase();
            let badgeClass = 'bg-neutral-800 text-neutral-300 border-neutral-700';
            if (act.includes('BUKA')) badgeClass = 'bg-emerald-950/70 text-emerald-400 border-emerald-800/40';
            else if (act.includes('TUTUP')) badgeClass = 'bg-blue-950/70 text-blue-400 border-blue-800/40';
            else if (act.includes('FORCE_CLOSE') || act.includes('GAGAL') || act.includes('HAPUS') || act.includes('DELETE') || act.includes('CLEAR')) badgeClass = 'bg-red-950/70 text-red-400 border-red-800/40';
            else if (act.includes('KUOTA') || act.includes('UPDATE')) badgeClass = 'bg-purple-950/70 text-purple-400 border-purple-800/40';
            else if (act.includes('LOGIN')) badgeClass = 'bg-amber-950/70 text-amber-400 border-amber-800/40';

            const compactLogTime = (log.timestamp || '').replace(/^20\d\d-/, '');

            return `
                <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs lg:text-[10px] xl:text-xs 2xl:text-sm">
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 whitespace-nowrap">
                        <div class="sm:hidden font-mono text-neutral-300 text-[9px]">${compactLogTime}</div>
                        <div class="hidden sm:block font-mono text-neutral-300 text-[11px] lg:text-[10px] xl:text-xs">${log.timestamp || '-'}</div>
                        <div class="mt-0.5 lg:hidden">
                            <span class="px-1.5 py-0.2 rounded bg-neutral-900 border border-neutral-700 font-mono text-[8.5px] sm:text-[9px] text-neutral-300 font-semibold">${Utils.escapeHtml(log.user || 'system')}</span>
                        </div>
                    </td>
                    <td class="hidden lg:table-cell px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-bold text-neutral-200 whitespace-nowrap">
                        <span class="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 font-mono text-[10px] lg:text-[9px] xl:text-xs">${Utils.escapeHtml(log.user || 'system')}</span>
                    </td>
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 whitespace-nowrap">
                        <span class="px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] lg:text-[9px] xl:text-xs font-bold border ${badgeClass}">${Utils.escapeHtml(log.action || '-')}</span>
                        <div class="mt-0.5 lg:hidden font-mono text-[8.5px] sm:text-[9px] text-neutral-500">${Utils.escapeHtml(log.ip_address || '-')}</div>
                    </td>
                    <td class="px-1.5 sm:px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 text-neutral-300 truncate max-w-[75px] sm:max-w-[170px] md:max-w-[220px] lg:max-w-[180px] xl:max-w-[300px] 2xl:max-w-[450px]" title="${Utils.escapeHtml(log.detail || '-')}">
                        ${Utils.escapeHtml(log.detail || '-')}
                    </td>
                    <td class="hidden lg:table-cell px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 font-mono text-[10px] lg:text-[9px] xl:text-xs text-neutral-500 whitespace-nowrap">${log.ip_address || '-'}</td>
                    <td class="px-1 sm:px-2 lg:px-2 xl:px-3.5 2xl:px-4 py-1.5 lg:py-1 xl:py-1.5 2xl:py-2.5 text-center whitespace-nowrap">
                        <button  data-on-click="Shift.openUserLogDetail" data-on-click-args='${JSON.stringify([globalIndex]).split("'").join("&#39;")}' title="Lihat Detail Log"
                            class="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-[9px] sm:text-[10px] lg:text-[9px] xl:text-xs font-semibold transition-colors">
                            Detail
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderUserLogsPagination(staffLogs.length);
    },
    };
})();
