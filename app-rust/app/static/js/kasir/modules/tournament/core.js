(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};

// Ekstensi API global
API.tournament = {
    list: () => API.request('/api/v1/kasir/tournament/'),
    get: (id) => API.request(`/api/v1/kasir/tournament/${id}`),
    create: (data) => API.request('/api/v1/kasir/tournament/', { method: 'POST', body: JSON.stringify(data) }),
    saveSkor: (matchId, data) => API.request(`/api/v1/kasir/tournament/match/${matchId}/skor`, { method: 'POST', body: JSON.stringify(data) }),
    nextSwiss: (id) => API.request(`/api/v1/kasir/tournament/${id}/swiss/next`, { method: 'POST' }),
    finishStage: (stageId, data) => API.request(`/api/v1/kasir/tournament/stage/${stageId}/finish`, { method: 'POST', body: JSON.stringify(data) }),
    delete: (id) => API.request(`/api/v1/kasir/tournament/${id}`, { method: 'DELETE' })
};

    const core = {
    activeTournamentId: null,
    activeStageId: null,
    activeData: null,

    isKasir() {
        return window.App && App.user && App.user.role === 'kasir';
    },

    isReadOnly() {
        return this.isKasir() || (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0');
    },

    async load() {
        this.showListView();
        await this.renderList();
    },

    showListView() {
        document.getElementById('tournament-list-view').classList.remove('hidden');
        document.getElementById('tournament-detail-view').classList.add('hidden');
        this.activeTournamentId = null;
        this.activeStageId = null;
        this.activeData = null;
    },

    showDetailView(tId) {
        document.getElementById('tournament-list-view').classList.add('hidden');
        document.getElementById('tournament-detail-view').classList.remove('hidden');
        this.activeTournamentId = tId;
        this.renderDetail(tId);
    },

    _lastListFingerprint: null,
    _lastDetailFingerprint: null,

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'tournament') return;
        const modalBuat = document.getElementById('modal-buat-turnamen');
        const modalSkor = document.getElementById('modal-input-skor');
        const modalLolos = document.getElementById('modal-loloskan-playoff');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');

        const isAnyModalOpen = (modalBuat && !modalBuat.classList.contains('hidden')) ||
            (modalSkor && !modalSkor.classList.contains('hidden')) ||
            (modalLolos && !modalLolos.classList.contains('hidden')) ||
            isAppModalOpen;

        if (isAnyModalOpen) return;

        if (this.activeTournamentId) {
            return this.renderDetail(this.activeTournamentId, true);
        } else {
            return this.renderList(true);
        }
    },

    // ===== RENDER LIST TURNAMEN =====
    async renderList(isSilent = false) {
        const grid = document.getElementById('tournaments-grid');
        if (!grid) return;
        if (!isSilent && (!this._cachedList || this._cachedList.length === 0) && typeof Skeleton !== 'undefined') {
            grid.innerHTML = Skeleton.tournamentCards(6);
        }

        try {
            const res = await API.tournament.list();
            const tournaments = res.tournaments || [];
            const newFingerprint = JSON.stringify(tournaments.map(t => ({ id: t.id, status: t.status, teams: t.teams_count })));
            if (isSilent && this._lastListFingerprint === newFingerprint) {
                return; // Data list tidak berubah
            }
            this._lastListFingerprint = newFingerprint;
            this._cachedList = tournaments;

            if (tournaments.length === 0) {
                grid.innerHTML = `
                    <div class="col-span-full py-16 border border-dashed border-[#2a2a2a] rounded-xl flex flex-col items-center justify-center text-center">
                        <p class="text-xs lg:text-base text-neutral-500">Belum ada turnamen yang dibuat.</p>
                        ${this.isKasir() ? '' : `
                        <button  data-on-click="Tournament.openCreateModal" class="mt-4 px-4 py-2.5 bg-neutral-100 hover:bg-white text-black text-xs lg:text-base font-bold rounded-lg transition-all">
                            Buat Turnamen Pertama
                        </button>`}
                    </div>
                `;
                return;
            }

            grid.innerHTML = tournaments.map(t => {
                const isSelesai = t.status === 'selesai';
                const escapeHtml = (str) => {
                    if (str === null || str === undefined) return '';
                    return String(str)
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                };

                const statusColor = isSelesai 
                    ? 'bg-neutral-800 text-neutral-400' 
                    : 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30';
                
                return `
                    <div class="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl p-5 hover:border-neutral-500 transition-all flex flex-col justify-between h-[180px]">
                        <div>
                            <div class="flex items-start justify-between gap-3">
                                <h3 class="text-xs lg:text-base font-bold text-neutral-100 truncate flex-1">${escapeHtml(t.nama)}</h3>
                                <span class="px-2 py-0.5 rounded text-[8px] lg:text-[10px] font-bold tracking-wider uppercase ${statusColor}">
                                    ${escapeHtml(t.status)}
                                </span>
                            </div>
                            <p class="text-[10px] lg:text-sm text-neutral-500 mt-2 line-clamp-2">${escapeHtml(t.deskripsi || 'Tidak ada deskripsi.')}</p>
                        </div>
                        <div class="flex items-center justify-between mt-4 border-t border-[#171717]/80 pt-3">
                            <span class="text-[10px] lg:text-xs text-neutral-500 font-mono">${t.teams_count} Tim Terdaftar</span>
                            <div class="flex gap-2">
                                ${this.isKasir() ? '' : `
                                <button  data-on-click="Tournament.deleteTournament" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors remote-hide-action" title="Hapus Turnamen">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                    </svg>
                                </button>`}
                                <button  data-on-click="Tournament.showDetailView" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="px-3.5 py-2 bg-[#0f0f0f] border border-[#2a2a2a] hover:bg-[#151515] text-neutral-200 text-xs lg:text-sm font-bold rounded-lg transition-colors">
                                    Buka Turnamen
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

        } catch (err) {
            if (!isSilent) {
                grid.innerHTML = `<div class="col-span-full py-12 text-center text-red-400 text-xs lg:text-base">Gagal memuat turnamen: ${Utils.escapeHtml(err.message)}</div>`;
            }
        }
    },
    };
    window.__TM_TournamentParts.core = core;
})();
