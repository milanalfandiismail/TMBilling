// static/js/kasir/modules/maintenance/render.js
(function () {
    window.__TM_Maintenance = window.__TM_Maintenance || {};
    window.__TM_Maintenance.render = {
        prevPage() {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.renderTickets();
            }
        },

        nextPage() {
            if (this.currentPage < this.totalPages) {
                this.currentPage++;
                this.renderTickets();
            }
        },

        renderPagination() {
            const container = document.getElementById('maint-pagination');
            const pageInfo = document.getElementById('maint-page-info');
            const prevBtn = document.getElementById('maint-prev-btn');
            const nextBtn = document.getElementById('maint-next-btn');
            if (!container || !pageInfo) return;

            const total = this.tickets ? this.tickets.length : 0;
            if (total === 0) {
                container.classList.add('hidden');
                return;
            }
            container.classList.remove('hidden');

            const start = (this.currentPage - 1) * this.perPage + 1;
            const end = Math.min(this.currentPage * this.perPage, total);
            pageInfo.innerText = `Menampilkan ${start} - ${end} dari ${total} tiket (Hal. ${this.currentPage} / ${this.totalPages})`;

            if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
            if (nextBtn) nextBtn.disabled = this.currentPage >= this.totalPages;
        },

        updateStats() {
            let baru = 0;
            let proses = 0;
            let selesai = 0;
            let nonaktif = 0;

            this.tickets.forEach(t => {
                if (t.status === 'BARU') baru++;
                else if (t.status === 'DIPROSES') proses++;
                else if (t.status === 'SELESAI') selesai++;
            });

            // Hitung PC nonaktif
            nonaktif = this.pcs.filter(pc => !pc.aktif).length;

            const statBaru = document.getElementById('stat-maint-baru');
            const statProses = document.getElementById('stat-maint-proses');
            const statSelesai = document.getElementById('stat-maint-selesai');
            const statNonaktif = document.getElementById('stat-maint-nonaktif');

            if (statBaru) statBaru.innerText = baru;
            if (statProses) statProses.innerText = proses;
            if (statSelesai) statSelesai.innerText = selesai;
            if (statNonaktif) statNonaktif.innerText = nonaktif;
        },

        renderTickets() {
            const tbody = document.getElementById('maintenance-tickets-tbody');
            if (!this.tickets || this.tickets.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="py-6 text-center text-neutral-500 text-xs lg:text-[10px] xl:text-[11px] 2xl:text-sm">Tidak ada tiket perbaikan yang aktif.</td>
                    </tr>
                `;
                this.renderPagination();
                return;
            }

            const startIndex = (this.currentPage - 1) * this.perPage;
            const pageTickets = this.tickets.slice(startIndex, startIndex + this.perPage);

            tbody.innerHTML = pageTickets.map(t => {
                let prioritasClass = 'bg-neutral-800 text-neutral-400';
                if (t.prioritas === 'KRITIS') prioritasClass = 'bg-red-950/40 text-red-400 border border-red-900/30';
                else if (t.prioritas === 'TINGGI') prioritasClass = 'bg-amber-950/40 text-amber-400 border border-amber-900/30';
                else if (t.prioritas === 'SEDANG') prioritasClass = 'bg-blue-950/40 text-blue-400 border border-blue-900/30';

                let statusClass = 'bg-neutral-900 text-neutral-500';
                if (t.status === 'BARU') statusClass = 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/30';
                else if (t.status === 'DIPROSES') statusClass = 'bg-blue-950/40 text-blue-400 border border-blue-900/30';
                else if (t.status === 'SELESAI') statusClass = 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30';
                else if (t.status === 'DITOLAK') statusClass = 'bg-red-950/40 text-red-400 border border-red-900/30';

                let actionButtons = `
                    <button  data-on-click="Maintenance.openDetailModal" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="p-1 sm:px-2 sm:py-0.5 bg-[#171717] border border-[#262626] text-neutral-300 rounded hover:bg-neutral-100 hover:text-black text-[9px] xl:text-[10px] font-bold transition-colors" title="Lihat Detail Lengkap"><span class="sm:hidden">🔍</span><span class="hidden sm:inline">Detail</span></button>
                `;
                const isAdmin = !(window.App && App.user && App.user.role === 'kasir');

                if (t.status === 'BARU') {
                    actionButtons += `
                        <button  data-on-click="Maintenance.changeStatus" data-on-click-args='${JSON.stringify([t.id, "DIPROSES"]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-blue-600/20 border border-blue-600/30 text-blue-400 rounded hover:bg-blue-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Proses"><span class="sm:hidden">▶</span><span class="hidden sm:inline">Proses</span></button>
                        <button  data-on-click="Maintenance.openUpdateModal" data-on-click-args='${JSON.stringify([t.id, t.status]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-red-600/20 border border-red-600/30 text-red-400 rounded hover:bg-red-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Tolak"><span class="sm:hidden">✕</span><span class="hidden sm:inline">Tolak</span></button>
                    `;
                } else if (t.status === 'DIPROSES') {
                    actionButtons += `
                        <button  data-on-click="Maintenance.openUpdateModal" data-on-click-args='${JSON.stringify([t.id, t.status]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-emerald-600/20 border border-emerald-600/30 text-emerald-400 rounded hover:bg-emerald-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Selesaikan"><span class="sm:hidden">✓</span><span class="hidden sm:inline">Selesai</span></button>
                    `;
                }

                if (isAdmin) {
                    actionButtons += `
                        <button  data-on-click="Maintenance.deleteTicket" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-red-600/20 border border-red-600/30 text-red-400 rounded hover:bg-red-600 hover:text-white text-[9px] xl:text-[10px] font-bold transition-colors" title="Hapus"><span class="sm:hidden">🗑</span><span class="hidden sm:inline">Hapus</span></button>
                    `;
                }

                return `
                    <tr class="hover:bg-[#121212] transition-colors border-b border-[#1c1c1c] last:border-b-0">
                        <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle whitespace-nowrap">
                            <div class="flex flex-col">
                                <span class="font-mono font-bold text-neutral-100 text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${Utils.escapeHtml(t.pc_kode)}</span>
                                <div class="flex items-center gap-0.5 sm:gap-1 mt-0.5 whitespace-nowrap">
                                    <span class="px-1 py-0.2 rounded text-[7.5px] sm:text-[8px] xl:text-[9px] font-bold ${prioritasClass}">${Utils.escapeHtml(t.prioritas)}</span>
                                    <span class="px-1 py-0.2 rounded bg-neutral-800 text-neutral-400 font-bold uppercase text-[7.5px] sm:text-[8px] xl:text-[9px]">${Utils.escapeHtml(t.kategori)}</span>
                                </div>
                            </div>
                        </td>
                        <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle text-neutral-200 cursor-pointer group"  data-on-click="Maintenance.openDetailModal" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' title="Klik untuk melihat detail masalah">
                            <div class="flex flex-col min-w-0 max-w-[55px] sm:max-w-[150px] md:max-w-[200px] xl:max-w-xs">
                                <div class="font-bold text-neutral-100 group-hover:text-white group-hover:underline transition-colors truncate text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${Utils.escapeHtml(t.judul)}</div>
                                ${t.deskripsi ? `<div class="text-[8.5px] sm:text-[9px] xl:text-[10px] text-neutral-500 truncate mt-0.5">${Utils.escapeHtml(t.deskripsi)}</div>` : ''}
                            </div>
                        </td>
                        <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle">
                            <div class="lg:hidden flex flex-col min-w-0">
                                <span class="px-1.5 py-0.5 rounded text-[8px] font-bold self-start ${statusClass}">${Utils.escapeHtml(t.status)}</span>
                                <span class="text-[9px] text-neutral-300 font-medium truncate mt-0.5">${Utils.escapeHtml(t.reporter)}</span>
                            </div>
                            <div class="hidden lg:flex flex-col min-w-0">
                                <span class="font-bold text-neutral-200 text-xs lg:text-[11px] xl:text-xs 2xl:text-sm truncate">${Utils.escapeHtml(t.reporter)}</span>
                                <span class="text-[9px] xl:text-[10px] text-neutral-500 font-mono mt-0.5 truncate">${Utils.escapeHtml(t.created_at)}</span>
                            </div>
                        </td>
                        <td class="hidden lg:table-cell py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1.5 sm:px-2 xl:px-2.5 2xl:px-3 align-middle whitespace-nowrap">
                            <span class="px-1.5 py-0.5 rounded text-[8px] xl:text-[9px] font-bold ${statusClass}">${Utils.escapeHtml(t.status)}</span>
                        </td>
                        <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-0.5 sm:px-2 xl:px-2.5 2xl:px-3 align-middle text-right whitespace-nowrap">
                            <div class="flex items-center justify-end gap-0.5 sm:gap-1 whitespace-nowrap">${actionButtons}</div>
                        </td>
                    </tr>
                `;
            }).join('');

            this.renderPagination();
        },
    };
})();
