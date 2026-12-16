(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};
    const swiss = {
    // ===== RENDER STAGE: SWISS STAGE =====
    renderSwiss(stage, matches, standings) {
        const container = document.getElementById('stage-view-content');
        
        // Temukan ronde terbesar
        const maxRound = matches.length > 0 ? Math.max(...matches.map(m => m.round_number)) : 1;

        let standingsRows = standings.map((s, idx) => {
            return `
                <tr class="border-b border-[#171717]/80 text-xs lg:text-base">
                    <td class="py-3 px-4 font-mono font-bold text-neutral-500 text-center text-xs lg:text-base">${idx + 1}</td>
                    <td class="py-3 px-4 font-bold text-neutral-200">${s.nama_tim}</td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-emerald-400 text-xs lg:text-base">${s.wins}</td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-neutral-500 text-xs lg:text-base">${s.losses}</td>
                    <td class="py-3 px-4 text-center font-mono text-neutral-500 text-xs lg:text-base">${s.byes}</td>
                </tr>
            `;
        }).join('');

        if (standings.length === 0) {
            standingsRows = '<tr><td colspan="5" class="py-8 text-center text-neutral-600 text-xs lg:text-base">Belum ada tim terdaftar.</td></tr>';
        }

        // Kelompokkan match ronde aktif
        const activeRoundMatches = matches.filter(m => m.round_number === maxRound);
        const allCompleted = activeRoundMatches.length > 0 && activeRoundMatches.every(m => m.pemenang_id !== null);

        let matchCards = activeRoundMatches.map(m => {
            const t1 = m.tim1_nama || '(BYE)';
            const t2 = m.tim2_nama || '(BYE)';
            const hasWinner = m.pemenang_id !== null;

            let scoreText = 'Belum dimainkan';
            if (hasWinner) {
                if (m.tim2_id) {
                    scoreText = `<span class="font-mono font-black text-sm lg:text-base text-neutral-100">${m.skor1} - ${m.skor2}</span>`;
                } else {
                    scoreText = '<span class="text-xs lg:text-sm text-neutral-500 italic">BYE (Kemenangan Otomatis)</span>';
                }
            }

            const cardClickAction = (m.tim2_id && !this.isReadOnly())
                ? ` data-on-click="Tournament.openSkorModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}'`
                : '';

            return `
                <div ${cardClickAction} class="bg-[#0a0a0a] border border-[#2a2a2a] ${m.tim2_id && !this.isReadOnly() ? 'hover:border-neutral-500 cursor-pointer' : ''} rounded-xl p-4 flex items-center justify-between gap-4 transition-all">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 text-[10px] lg:text-xs text-neutral-600 font-mono mb-2">
                            <span>Match #${m.match_number}</span>
                            ${m.bo_format > 1 ? `<span class="text-neutral-500">BO${m.bo_format}</span>` : ''}
                        </div>
                        <div class="space-y-1">
                            <div class="text-xs lg:text-base font-bold ${hasWinner && m.pemenang_id === m.tim1_id ? 'text-neutral-100' : 'text-neutral-400'} truncate">${Utils.escapeHtml(t1)}</div>
                            ${m.tim2_id ? `<div class="text-xs lg:text-base font-bold ${hasWinner && m.pemenang_id === m.tim2_id ? 'text-neutral-100' : 'text-neutral-400'} truncate">${Utils.escapeHtml(t2)}</div>` : ''}
                        </div>
                    </div>
                    <div class="text-right shrink-0">
                        ${scoreText}
                    </div>
                </div>
            `;
        }).join('');

        if (activeRoundMatches.length === 0) {
            matchCards = '<div class="py-12 text-center text-neutral-600 text-xs lg:text-base border border-dashed border-[#2a2a2a] rounded-xl">Belum ada pertandingan dibuat.</div>';
        }

        // Tampilkan tombol Lanjut Ronde atau Loloskan
        let actionButtons = '';
        const isLastStage = this.activeData.stages.find(s => s.urutan === stage.urutan + 1) === undefined;
        const isKasir = this.isKasir();

        if (allCompleted) {
            if (isLastStage) {
                actionButtons = isKasir ? '' : `
                    <button  data-on-click="Tournament.finishStage" data-on-click-args='${JSON.stringify([stage.id]).split("'").join("&#39;")}' class="remote-hide-action w-full py-2.5 px-4 bg-neutral-100 hover:bg-white text-black text-xs lg:text-base font-bold rounded-lg transition-colors">
                        Selesaikan Turnamen & Simpan Hasil
                    </button>
                `;
            } else {
                actionButtons = isKasir ? '' : `
                    <div class="grid grid-cols-2 gap-3 remote-hide-action">
                        <button  data-on-click="Tournament.triggerNextSwiss" data-on-click-args='${JSON.stringify([stage.turnamen_id]).split("'").join("&#39;")}' class="py-2.5 px-4 bg-[#0f0f0f] border border-[#2a2a2a] hover:bg-[#151515] text-neutral-200 text-xs lg:text-base font-bold rounded-lg transition-colors">
                            Buat Ronde Swiss #${maxRound + 1}
                        </button>
                        <button  data-on-click="Tournament.openQualifyModal" data-on-click-args='${JSON.stringify([stage.id]).split("'").join("&#39;")}' class="py-2.5 px-4 bg-neutral-100 hover:bg-white text-black text-xs lg:text-base font-bold rounded-lg transition-colors">
                            Loloskan Tim ke Playoffs
                        </button>
                    </div>
                `;
            }
        } else {
            actionButtons = `
                <div class="p-3 bg-neutral-900/40 border border-[#2a2a2a] text-neutral-500 text-center text-[10px] lg:text-xs font-bold uppercase tracking-wider rounded-lg">
                    Ronde ${maxRound} Masih Berlangsung
                </div>
            `;
        }

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        container.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <!-- Left: Standings -->
                <div class="col-span-1 lg:col-span-2 space-y-4">
                    <h3 class="text-xs lg:text-sm font-bold text-neutral-400 uppercase tracking-wider">Klasemen Sementara Swiss</h3>
                    <div class="bg-[#0a0a0a] border border-[#2a2a2a] rounded-xl overflow-hidden">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="bg-neutral-900/60 border-b border-[#2a2a2a] text-[10px] lg:text-sm font-bold uppercase tracking-wider text-neutral-500">
                                    <th class="py-3 px-4 w-12 text-center">Rank</th>
                                    <th class="py-3 px-4">Nama Tim</th>
                                    <th class="py-3 px-4 w-16 text-center">Menang</th>
                                    <th class="py-3 px-4 w-16 text-center">Kalah</th>
                                    <th class="py-3 px-4 w-16 text-center">BYE</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${standingsRows}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Right: Active Round Matches -->
                <div class="col-span-1 space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="text-xs lg:text-sm font-bold text-neutral-400 uppercase tracking-wider">Pertandingan Ronde ${maxRound}</h3>
                    </div>
                    <div class="space-y-3 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin">
                        ${matchCards}
                    </div>
                    <div class="pt-4 border-t border-[#2a2a2a] space-y-3">
                        ${actionButtons}
                    </div>
                </div>
            </div>
        `;
    },
    };
    window.__TM_TournamentParts.swiss = swiss;
})();
