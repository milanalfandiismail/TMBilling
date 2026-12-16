(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};
    const detail = {
    // ===== RENDER DETAIL TURNAMEN =====
    async renderDetail(tId, isSilent = false) {
        const stageContent = document.getElementById('stage-view-content');
        if (!stageContent) return;
        if (!isSilent && (!this.activeData || this.activeTournamentId !== tId) && typeof Skeleton !== 'undefined') {
            stageContent.innerHTML = Skeleton.tournamentBracket();
        }

        try {
            const res = await API.tournament.get(tId);
            const newFingerprint = JSON.stringify({
                tId,
                status: res.tournament?.status,
                stages: (res.stages || []).map(s => ({ id: s.id, status: s.status, matches: s.matches_count || s.matches?.length }))
            });
            if (isSilent && this._lastDetailFingerprint === newFingerprint) {
                return; // Detail tidak berubah
            }
            this._lastDetailFingerprint = newFingerprint;
            this.activeData = res;

            const nameEl = document.getElementById('detail-tournament-name');
            const descEl = document.getElementById('detail-tournament-desc');
            if (nameEl) nameEl.innerText = res.tournament.nama;
            if (descEl) descEl.innerText = res.tournament.deskripsi || 'Tidak ada deskripsi.';

            // Status tag
            const statusEl = document.getElementById('detail-tournament-status');
            if (statusEl) {
                statusEl.innerText = res.tournament.status;
                statusEl.className = 'px-2 py-0.5 rounded text-[8px] lg:text-[10px] font-bold uppercase tracking-wider ' + 
                    (res.tournament.status === 'selesai' ? 'bg-neutral-800 text-neutral-400' : 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30');
            }

            // Render Stage Selector Tabs
            const tabContainer = document.getElementById('detail-stage-tabs');
            if (tabContainer) {
                tabContainer.innerHTML = '';
                
                if (res.stages.length > 0) {
                    // Cari stage aktif atau pertahankan stage yang sedang dipilih jika masih valid
                    let activeStage = res.stages.find(s => s.id === this.activeStageId);
                    if (!activeStage) activeStage = res.stages.find(s => s.status === 'aktif');
                    if (!activeStage) activeStage = res.stages[0];
                    this.activeStageId = activeStage.id;

                    tabContainer.innerHTML = res.stages.map(s => {
                        const isActive = s.id === this.activeStageId;
                        const tabClass = isActive 
                            ? 'bg-neutral-800 text-neutral-100 font-bold' 
                            : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#121212]';
                        return `
                            <button  data-on-click="Tournament.switchStage" data-on-click-args='${JSON.stringify([s.id]).split("'").join("&#39;")}' class="px-3.5 py-2 rounded-md text-xs lg:text-sm transition-colors ${tabClass}">
                                ${Utils.escapeHtml(s.nama)} (${Utils.escapeHtml(s.status)})
                            </button>
                        `;
                    }).join('');

                    this.renderActiveStage();
                } else {
                    stageContent.innerHTML = '<div class="py-16 text-center text-neutral-500 text-xs lg:text-base">Tidak ada tahapan turnamen ditemukan.</div>';
                }
            }

        } catch (err) {
            if (!isSilent) {
                stageContent.innerHTML = `<div class="py-16 text-center text-red-400 text-xs lg:text-base">Gagal memuat detail turnamen: ${Utils.escapeHtml(err.message)}</div>`;
            }
        }
    },

    switchStage(stageId) {
        this.activeStageId = stageId;
        // Update tab buttons style
        const res = this.activeData;
        const tabContainer = document.getElementById('detail-stage-tabs');
        tabContainer.innerHTML = res.stages.map(s => {
            const isActive = s.id === this.activeStageId;
            const tabClass = isActive 
                ? 'bg-neutral-800 text-neutral-100 font-bold' 
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-[#121212]';
            return `
                <button  data-on-click="Tournament.switchStage" data-on-click-args='${JSON.stringify([s.id]).split("'").join("&#39;")}' class="px-3.5 py-2 rounded-md text-xs lg:text-sm transition-colors ${tabClass}">
                    ${Utils.escapeHtml(s.nama)} (${Utils.escapeHtml(s.status)})
                </button>
            `;
        }).join('');

        this.renderActiveStage();
    },

    renderActiveStage() {
        const stageContent = document.getElementById('stage-view-content');
        const stage = this.activeData.stages.find(s => s.id === this.activeStageId);
        const matches = this.activeData.matches[this.activeStageId] || [];

        if (stage.tipe_format === 'single_elimination') {
            this.renderPlayoffs(stage, matches);
        } else if (stage.tipe_format === 'swiss') {
            const standings = this.activeData.standings[this.activeStageId] || [];
            this.renderSwiss(stage, matches, standings);
        }
    },
    };
    window.__TM_TournamentParts.detail = detail;
})();
