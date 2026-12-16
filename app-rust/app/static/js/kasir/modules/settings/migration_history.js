// app/static/js/kasir/modules/settings/migration_history.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns._getFilteredHistory = function (self) {
        if (!self._searchQuery) return self._historyList;
        const q = self._searchQuery;
        return self._historyList.filter(h => {
            const rev = (h.revision || '').toLowerCase();
            const down = (h.down_revision || '').toLowerCase();
            const desc = (h.description || '').toLowerCase();
            return rev.includes(q) || down.includes(q) || desc.includes(q);
        });
  };

  ns.renderHistoryPage = function (self) {
        const tbody = document.getElementById('migration-history-table');
        if (!tbody) return;

        const filtered = self._getFilteredHistory();

        if (!filtered || filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-neutral-500 text-[10px] sm:text-[11px] font-mono">Tidak ada riwayat migrasi yang cocok</td></tr>';
            self._updatePaginationControls(1, 1);
            return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / self._pageSize));
        if (self._currentPage > totalPages) self._currentPage = totalPages;
        if (self._currentPage < 1) self._currentPage = 1;

        const start = (self._currentPage - 1) * self._pageSize;
        const pageItems = filtered.slice(start, start + self._pageSize);

        tbody.innerHTML = pageItems.map(h => {
            let statusBadge = '';
            if (h.is_head && h.is_current) {
                statusBadge = '<span class="text-emerald-400 font-bold text-[9px] sm:text-[10px]">⬆ HEAD / Aktif</span>';
            } else if (h.is_head) {
                statusBadge = '<span class="text-amber-400 font-bold text-[9px] sm:text-[10px]">⬆ HEAD</span>';
            } else if (h.is_current) {
                statusBadge = '<span class="text-blue-400 font-bold text-[9px] sm:text-[10px]">◉ Aktif</span>';
            } else {
                statusBadge = '<span class="text-neutral-600 text-[9px] sm:text-[10px]">—</span>';
            }

            const safeRev = (h.revision || '').replace(/'/g, "\'");

            return `
                <tr class="border-b border-[#171717] hover:bg-[#0a0a0a] transition-colors group">
                    <td class="py-2 text-[10px] sm:text-[11px] font-mono text-neutral-200 w-16 sm:w-20 align-top">${h.revision || '-'}</td>
                    <td class="py-2 text-[10px] sm:text-[11px] font-mono text-neutral-500 w-16 sm:w-20 hidden xl:table-cell align-top">${h.down_revision || '-'}</td>
                    <td class="py-2 text-[10px] sm:text-[11px] text-neutral-300 cursor-pointer hover:text-white align-top"  data-on-click="MigrationModule.showDetail" data-on-click-args='${JSON.stringify([safeRev]).split("'").join("&#39;")}' title="Klik untuk lihat detail">
                        <span class="break-words whitespace-normal leading-tight block hover:underline underline-offset-2 decoration-neutral-500">${h.description || '-'}</span>
                    </td>
                    <td class="py-2 text-center w-16 sm:w-20 align-top">${statusBadge}</td>
                    <td class="py-2 text-right w-9 sm:w-11 2xl:w-20 align-top">
                        <button type="button"  data-on-click="MigrationModule.showDetail" data-on-click-args='${JSON.stringify([safeRev]).split("'").join("&#39;")}' title="Lihat detail lengkap"
                            class="p-1 sm:px-1.5 sm:py-0.5 rounded text-[9px] sm:text-[10px] font-medium bg-[#141414] hover:bg-neutral-800 text-neutral-300 hover:text-white border border-[#222] transition-colors inline-flex items-center gap-1 shadow-sm">
                            <svg class="w-3 h-3 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                            </svg>
                            <span class="hidden 2xl:inline">Detail</span>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        self._updatePaginationControls(self._currentPage, totalPages);
  };

  ns._updatePaginationControls = function (self, curr, total) {
        const info = document.getElementById('migration-page-info');
        const prevBtn = document.getElementById('migration-prev-btn');
        const nextBtn = document.getElementById('migration-next-btn');

        if (info) {
            info.textContent = `Hal ${curr} dari ${total}`;
        }
        if (prevBtn) {
            prevBtn.disabled = curr <= 1;
            if (curr <= 1) {
                prevBtn.classList.add('opacity-40', 'cursor-not-allowed', 'text-neutral-600');
                prevBtn.classList.remove('text-neutral-300', 'hover:bg-[#1a1a1a]');
            } else {
                prevBtn.classList.remove('opacity-40', 'cursor-not-allowed', 'text-neutral-600');
                prevBtn.classList.add('text-neutral-300', 'hover:bg-[#1a1a1a]');
            }
        }
        if (nextBtn) {
            nextBtn.disabled = curr >= total;
            if (curr >= total) {
                nextBtn.classList.add('opacity-40', 'cursor-not-allowed', 'text-neutral-600');
                nextBtn.classList.remove('text-neutral-300', 'hover:bg-[#1a1a1a]');
            } else {
                nextBtn.classList.remove('opacity-40', 'cursor-not-allowed', 'text-neutral-600');
                nextBtn.classList.add('text-neutral-300', 'hover:bg-[#1a1a1a]');
            }
        }
  };
})();
