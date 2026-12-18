// app/static/js/kasir/modules/game/game_render.js

(function () {
    window.__TM_GameParts = window.__TM_GameParts || {};
    Object.assign(window.__TM_GameParts, {
    renderGames() {
        const tbody = document.getElementById('game-table-body');
        const emptyState = document.getElementById('game-empty-state');
        if (!tbody || !emptyState) return;

        const isMobile = window.innerWidth < 768;
        const total = this.games.length;
        const totalPages = Math.ceil(total / this.perPage) || 1;
        this.currentPage = Math.max(1, Math.min(this.currentPage, totalPages));

        if (total === 0) {
            tbody.innerHTML = '';
            emptyState.classList.remove('hidden');
            this.updatePagination(0, 0, 0, 1);
            return;
        }

        emptyState.classList.add('hidden');

        const startIndex = (this.currentPage - 1) * this.perPage;
        const endIndex = Math.min(startIndex + this.perPage, total);
        const pageGames = this.games.slice(startIndex, endIndex);

        let html = '';
        pageGames.forEach(g => {
            const defaultIcon = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMWExYTFhIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZpbGw9IiM2NjYiIGR5PSIuM2VtIiBmb250LXNpemU9IjEweHgiIHRleHQtYW5jaG9yPSJtaWRkbGUiPj88L3RleHQ+PC9zdmc+";
            const iconUrl = g.icon_url && window.API ? API.resolveMediaUrl(g.icon_url) : (g.icon_url || defaultIcon);
            const isApp = (g.tipe || 'game').toLowerCase() === 'aplikasi';
            const tipeBadge = isApp 
                ? '<span class="px-1.5 py-0.5 rounded text-[10px] 2xl:text-xs font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 uppercase">Aplikasi</span>'
                : '<span class="px-1.5 py-0.5 rounded text-[10px] 2xl:text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase">Game</span>';

            const katList = Array.isArray(g.kategori_list) && g.kategori_list.length > 0 
                ? g.kategori_list 
                : (g.kategori ? g.kategori.split(',').map(k => k.trim()).filter(Boolean) : []);

            let tagsHtml = '';
            if (katList.length > 0) {
                tagsHtml = katList.map(tag => `<span class="px-1.5 py-0.5 bg-[#141414] border border-[#1c1c1c] rounded text-[10px] 2xl:text-xs text-neutral-300 font-mono inline-block">${Utils.escapeHtml(tag)}</span>`).join(' ');
            } else {
                tagsHtml = '<span class="text-neutral-600 text-xs">-</span>';
            }

            if (isMobile) {
                // ===== MOBILE (< 768px): 3 Kolom Fluid (0px Horizontal Overflow) =====
                html += `
                    <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs">
                        <!-- Col 1: Cover + Nama + Tipe (50%) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden">
                            <div class="flex items-center gap-2">
                                <img src="${Utils.escapeHtml(iconUrl)}" alt="${Utils.escapeHtml(g.nama)}"
                                    class="w-8 h-11 rounded object-cover border border-[#1c1c1c] bg-[#141414] shadow-sm flex-shrink-0 ${g.icon ? 'cursor-pointer' : ''}" 
                                    data-on-error="gambarGagal" data-on-error-args='["${defaultIcon}"]' data-on-error-el 
                                    ${g.icon ? ` data-on-click="GameManagement.openLightbox" data-on-click-args='${JSON.stringify([iconUrl, g.nama, (g.tipe || 'game'), (g.kategori || '')]).split("'").join("&#39;")}'` : ''}>
                                <div class="min-w-0 flex-1">
                                    <div class="font-bold text-neutral-100 text-[11px] truncate leading-tight">${Utils.escapeHtml(g.nama)}</div>
                                    <div class="mt-0.5 flex items-center gap-1">${tipeBadge}</div>
                                </div>
                            </div>
                        </td>
                        <!-- Col 2: Kategori & Status (30%) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden">
                            <div class="truncate max-w-[100px] text-[10px] 2xl:text-xs text-neutral-400 leading-tight">${Utils.escapeHtml(katList.slice(0, 2).join(', ') || '-')}</div>
                            <div class="mt-0.5">
                                <span class="font-mono text-[10px] font-bold ${g.aktif ? 'text-emerald-400' : 'text-neutral-500'}">
                                    ${g.aktif ? '● AKTIF' : '○ NONAKTIF'}
                                </span>
                            </div>
                        </td>
                        <!-- Col 3: Aksi (20% text-center) -->
                        <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center align-middle overflow-hidden remote-hide-action">
                            <div class="flex items-center justify-center gap-1">
                                <button  data-on-click="GameManagement.openEditModal" data-on-click-args='${JSON.stringify([g]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-neutral-300 hover:bg-neutral-100 hover:text-black transition-colors flex items-center justify-center shadow-sm" title="Edit">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                <button  data-on-click="GameManagement.archiveGame" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-amber-400 hover:bg-amber-500 hover:text-black transition-colors flex items-center justify-center shadow-sm" title="Arsipkan">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                                </button>
                                <button  data-on-click="GameManagement.deleteGame" data-on-click-args='${JSON.stringify([g.id, g.nama]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center shadow-sm" title="Hapus permanen">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            } else {
                // ===== DESKTOP / TABLET (>= 768px): 5 Kolom Proporsional =====
                html += `
                    <tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs 2xl:text-sm">
                        <!-- Col 1: Cover + Nama + Path (36%) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden">
                            <div class="flex items-center gap-3">
                                <img src="${Utils.escapeHtml(iconUrl)}" alt="${Utils.escapeHtml(g.nama)}"
                                    class="w-8 h-11 xl:w-9 xl:h-12 rounded object-cover border border-[#1c1c1c] bg-[#141414] shadow-sm flex-shrink-0 ${g.icon ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}" 
                                    data-on-error="gambarGagal" data-on-error-args='["${defaultIcon}"]' data-on-error-el 
                                    ${g.icon ? ` data-on-click="GameManagement.openLightbox" data-on-click-args='${JSON.stringify([iconUrl, g.nama, (g.tipe || 'game'), (g.kategori || '')]).split("'").join("&#39;")}' title="Klik untuk lihat ukuran penuh"` : ''}>
                                <div class="min-w-0 flex-1">
                                    <div class="font-bold text-neutral-100 text-xs 2xl:text-sm truncate">${Utils.escapeHtml(g.nama)}</div>
                                    <div class="text-[10px] 2xl:text-xs text-neutral-500 font-mono mt-0.5 truncate max-w-xs" title="${Utils.escapeHtml(g.exe_path || '-')}">${Utils.escapeHtml(g.exe_path || '-')}</div>
                                </div>
                            </div>
                        </td>
                        <!-- Col 2: Jenis (w-20 text-center) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden">
                            ${tipeBadge}
                        </td>
                        <!-- Col 3: Kategori / Genre (26%) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden">
                            <div class="flex flex-wrap gap-1 items-center">
                                ${tagsHtml}
                            </div>
                        </td>
                        <!-- Col 4: Publik (w-16 text-center) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden">
                            <span class="font-bold text-xs ${g.aktif ? 'text-emerald-400' : 'text-neutral-500'}">
                                ${g.aktif ? 'YA' : 'TIDAK'}
                            </span>
                        </td>
                        <!-- Col 5: Aksi (w-24 text-center) -->
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden remote-hide-action">
                            <div class="flex justify-center items-center gap-1.5">
                                ${g.icon ? `
                                <button  data-on-click="GameManagement.openLightbox" data-on-click-args='${JSON.stringify([iconUrl, g.nama, (g.tipe || 'game'), (g.kategori || '')]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-neutral-300 hover:bg-neutral-100 hover:text-black transition-colors flex items-center justify-center shadow-sm" title="Lihat Fullscreen">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                                </button>
                                ` : ''}
                                <button  data-on-click="GameManagement.openEditModal" data-on-click-args='${JSON.stringify([g]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-neutral-300 hover:bg-neutral-100 hover:text-black transition-colors flex items-center justify-center shadow-sm" title="Edit">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                                </button>
                                <button  data-on-click="GameManagement.archiveGame" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-amber-400 hover:bg-amber-500 hover:text-black transition-colors flex items-center justify-center shadow-sm" title="Arsipkan">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7v13H4V7m16 0H4m16 0l-1.5-3h-13L4 7m5 5v5m6-5v5"></path></svg>
                                </button>
                                <button  data-on-click="GameManagement.deleteGame" data-on-click-args='${JSON.stringify([g.id, g.nama]).split("'").join("&#39;")}' 
                                    class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center shadow-sm" title="Hapus permanen">
                                    <svg class="w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }
        });
        tbody.innerHTML = html;
        this.updatePagination(startIndex + 1, endIndex, total, totalPages);
    },

    updatePagination(start, end, total, totalPages) {
        const infoEl = document.getElementById('game-page-info');
        const currEl = document.getElementById('game-page-current');
        const prevBtn = document.getElementById('btn-game-prev');
        const nextBtn = document.getElementById('btn-game-next');

        if (infoEl) {
            infoEl.textContent = total > 0 ? `Menampilkan ${start} - ${end} dari ${total} item` : 'Menampilkan 0 item';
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
            this.renderGames();
        }
    },

    nextPage() {
        const totalPages = Math.ceil(this.games.length / this.perPage) || 1;
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.renderGames();
        }
    },
    });
})();
