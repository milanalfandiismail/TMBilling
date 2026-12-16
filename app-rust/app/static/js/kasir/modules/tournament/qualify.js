(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};
    const qualify = {
    // ===== SWISS QUALIFICATION TO PLAYOFFS =====
    openQualifyModal(stageId) {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        const listContainer = document.getElementById('qualify-teams-list');
        listContainer.innerHTML = '';

        // Ambil standings dari activeData untuk stage ini
        const standings = this.activeData.standings[stageId] || [];

        listContainer.innerHTML = standings.map((s, idx) => {
            // Rekomendasi auto-tick untuk mempermudah admin (misal top 4 atau top 8)
            const shouldTick = idx < 4 || idx < 8; // Disarankan loloskan 4 atau 8 tim
            
            return `
                <label class="flex items-center justify-between p-2.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] hover:border-neutral-700 cursor-pointer select-none">
                    <div class="flex items-center gap-3">
                        <span class="text-[10px] lg:text-xs font-mono font-bold text-neutral-500">#${idx + 1}</span>
                        <span class="text-xs lg:text-base font-bold text-neutral-200">${Utils.escapeHtml(s.nama_tim)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] lg:text-xs font-mono font-bold text-emerald-400">${s.wins}W - ${s.losses}L</span>
                        <input type="checkbox" name="qualifier-team" value="${s.id}" ${shouldTick ? 'checked' : ''}
                            class="w-4 h-4 rounded bg-[#0a0a0a] border border-[#2a2a2a] text-neutral-100 focus:ring-0">
                    </div>
                </label>
            `;
        }).join('');

        document.getElementById('modal-loloskan-playoff').dataset.stageId = stageId;
        document.getElementById('modal-loloskan-playoff').classList.remove('hidden');
    },

    closeQualifyModal() {
        document.getElementById('modal-loloskan-playoff').classList.add('hidden');
    },

    async submitQualifiers() {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        const stageId = document.getElementById('modal-loloskan-playoff').dataset.stageId;
        const checkedBoxes = document.querySelectorAll('input[name="qualifier-team"]:checked');
        const qualified_team_ids = Array.from(checkedBoxes).map(cb => parseInt(cb.value));

        if (qualified_team_ids.length < 2) {
            Toast.error('Pilih minimal 2 tim untuk masuk ke babak Playoffs.');
            return;
        }

        // Warning jika jumlah tim bukan kelipatan pangkat 2 (misal 3 atau 5)
        const size = qualified_team_ids.length;
        const isPowerOf2 = (size & (size - 1)) === 0;
        
        if (!isPowerOf2) {
            Modal.confirm(`Jumlah tim terpilih (${size}) bukan kelipatan 2 (misal: 2, 4, 8, 16). Ini akan menghasilkan slot BYE di Playoffs. Lanjutkan?`, async () => {
                await this.sendFinishStage(stageId, qualified_team_ids);
            });
        } else {
            await this.sendFinishStage(stageId, qualified_team_ids);
        }
    },

    async sendFinishStage(stageId, qualified_team_ids) {
        try {
            const res = await API.tournament.finishStage(stageId, { qualified_team_ids });
            Toast.success(res.message);
            this.closeQualifyModal();
            this.renderDetail(this.activeTournamentId);
        } catch (err) {
            Toast.error(err.message || 'Gagal menyelesaikan tahapan');
        }
    },

    async finishStage(stageId) {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        Modal.confirm('Selesaikan turnamen ini secara permanen?', async () => {
            try {
                // Untuk tahap akhir turnamen, kirim list kosong
                const res = await API.tournament.finishStage(stageId, { qualified_team_ids: [1] }); // dummy
                Toast.success(res.message);
                this.renderDetail(this.activeTournamentId);
            } catch (err) {
                Toast.error(err.message || 'Gagal menyelesaikan turnamen');
            }
        });
    },

    // ===== DELETE TOURNAMENT =====
    deleteTournament(tId) {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        Modal.confirm('Apakah Anda yakin ingin menghapus turnamen ini secara permanen? Semua data pertandingan, tim, dan skor akan hilang.', async () => {
            try {
                const res = await API.tournament.delete(tId);
                Toast.success(res.message);
                this.renderList();
            } catch (err) {
                Toast.error(err.message || 'Gagal menghapus turnamen');
            }
        });
    }
    };
    window.__TM_TournamentParts.qualify = qualify;
})();
