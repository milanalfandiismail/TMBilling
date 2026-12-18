(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};
    const modals = {
    // ===== MODAL ACTIONS: CREATE TOURNAMENT =====
    openCreateModal() {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        document.getElementById('form-buat-turnamen').reset();
        document.getElementById('tim-count').innerText = '0 Tim terdeteksi';
        document.getElementById('modal-buat-turnamen').classList.remove('hidden');
    },

    closeCreateModal() {
        document.getElementById('modal-buat-turnamen').classList.add('hidden');
    },

    updateTimCount() {
        const text = document.getElementById('create-t-teams').value;
        const count = text.split('\n').map(t => t.strip ? t.strip() : t.trim()).filter(t => t.length > 0).length;
        document.getElementById('tim-count').innerText = `${count} Tim terdeteksi`;
    },

    async handleCreate(e) {
        e.preventDefault();
        const nama = document.getElementById('create-t-name').value.trim();
        const deskripsi = document.getElementById('create-t-desc').value.trim();
        const tipe_jalur = document.getElementById('create-t-format').value;
        const bo_format = document.getElementById('create-t-bo').value;
        const textTeams = document.getElementById('create-t-teams').value;
        
        const teams = textTeams.split('\n').map(t => t.trim()).filter(t => t.length > 0);
        
        if (teams.length < 2) {
            Toast.error('Harap masukkan minimal 2 nama tim.');
            return;
        }

        try {
            const res = await API.tournament.create({
                nama,
                deskripsi,
                tipe_jalur,
                bo_format,
                teams
            });
            Toast.success(res.message);
            this.closeCreateModal();
            this.showDetailView(res.tournament_id);
        } catch (err) {
            Toast.error(err.message || 'Gagal membuat turnamen');
        }
    },

    // ===== MODAL ACTIONS: SCORE INPUT =====
    openSkorModal(matchId, t1Name, t2Name, t1Id, t2Id, s1, s2) {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        const m = (this.activeData?.matches || []).find(x => x.id === matchId);
        if (m) {
            t1Name = t1Name || m.tim1_nama || '(Menunggu)';
            t2Name = t2Name || m.tim2_nama || '(Menunggu)';
            t1Id = t1Id !== undefined ? t1Id : (m.tim1_id || 0);
            t2Id = t2Id !== undefined ? t2Id : (m.tim2_id || 0);
            s1 = s1 !== undefined ? s1 : m.skor1;
            s2 = s2 !== undefined ? s2 : m.skor2;
        }
        if (!t1Id || !t2Id) {
            // Jika ada salah satu tim belum terisi di bracket, jangan ijinkan input
            return;
        }
        
        document.getElementById('skor-match-id').value = matchId;
        document.getElementById('skor-team1-name').innerText = t1Name;
        document.getElementById('skor-team2-name').innerText = t2Name;
        
        document.getElementById('skor-team1-val').value = s1 || 0;
        document.getElementById('skor-team2-val').value = s2 || 0;
        
        // Pilihan override pemenang
        const optT1 = document.getElementById('skor-opt-t1');
        const optT2 = document.getElementById('skor-opt-t2');
        
        optT1.value = t1Id;
        optT1.innerText = t1Name;
        optT2.value = t2Id;
        optT2.innerText = t2Name;
        
        document.getElementById('skor-winner-id').value = ""; // Default auto-detect
        
        document.getElementById('modal-input-skor').classList.remove('hidden');
    },

    closeSkorModal() {
        document.getElementById('modal-input-skor').classList.add('hidden');
    },

    async handleSaveSkor(e) {
        e.preventDefault();
        const matchId = document.getElementById('skor-match-id').value;
        const skor1 = parseInt(document.getElementById('skor-team1-val').value) || 0;
        const skor2 = parseInt(document.getElementById('skor-team2-val').value) || 0;
        const pemenang_id = document.getElementById('skor-winner-id').value;

        try {
            const data = { skor1, skor2 };
            if (pemenang_id) data.pemenang_id = pemenang_id;

            const res = await API.tournament.saveSkor(matchId, data);
            Toast.success(res.message);
            this.closeSkorModal();
            this.renderDetail(this.activeTournamentId);
        } catch (err) {
            Toast.error(err.message || 'Gagal menyimpan skor');
        }
    },

    // ===== SWISS NEXT ROUND MATCHMAKING =====
    async triggerNextSwiss(tId) {
        if (this.isReadOnly()) {
            Toast.error('Akses Ditolak: Turnamen bersifat read-only di cabang remote.');
            return;
        }
        try {
            const res = await API.tournament.nextSwiss(tId);
            Toast.success(res.message);
            this.renderDetail(tId);
        } catch (err) {
            Toast.error(err.message || 'Gagal membuat ronde baru');
        }
    },
    };
    window.__TM_TournamentParts.modals = modals;
})();
