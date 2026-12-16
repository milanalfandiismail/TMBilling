(function () {
    window.__TM_TournamentParts = window.__TM_TournamentParts || {};
    const playoffs = {
    // ===== RENDER STAGE: PLAYOFFS BRACKET =====
    renderPlayoffs(stage, matches) {
        const container = document.getElementById('stage-view-content');
        
        if (matches.length === 0) {
            container.innerHTML = `
                <div class="py-16 text-center text-neutral-500 text-xs lg:text-base border border-dashed border-[#2a2a2a] rounded-xl">
                    <p>Bagan belum dibuat untuk tahapan ini.</p>
                </div>
            `;
            return;
        }

        // Kelompokkan match berdasarkan round_number
        const rounds = {};
        matches.forEach(m => {
            if (!rounds[m.round_number]) rounds[m.round_number] = [];
            rounds[m.round_number].push(m);
        });

        const numRounds = Object.keys(rounds).length;
        
        // Buat DOM Columns
        let html = `
            <div class="flex flex-row justify-start items-stretch gap-8 overflow-x-auto py-8 min-h-[500px] scrollbar-mono">
        `;

        for (let r = 1; r <= numRounds; r++) {
            const roundMatches = rounds[r] || [];
            let roundName = `Babak ${r}`;
            if (r === numRounds) roundName = "Final";
            else if (r === numRounds - 1) roundName = "Semifinal";
            else if (r === numRounds - 2) roundName = "Perempat Final";

            html += `
                <div class="flex flex-col justify-around gap-6 min-w-[240px] select-none">
                    <div class="text-center text-[10px] lg:text-xs font-extrabold uppercase tracking-widest text-neutral-500 border-b border-[#2a2a2a] pb-2 mb-4">
                        ${roundName}
                    </div>
                    <div class="flex-1 flex flex-col justify-around gap-6">
            `;

            roundMatches.forEach(m => {
                const t1 = m.tim1_nama || '(Menunggu)';
                const t2 = m.tim2_nama || '(Menunggu)';
                const s1 = m.pemenang_id ? m.skor1 : '-';
                const s2 = m.pemenang_id ? m.skor2 : '-';
                const hasWinner = m.pemenang_id !== null;
                
                const isT1Winner = hasWinner && m.pemenang_id === m.tim1_id;
                const isT2Winner = hasWinner && m.pemenang_id === m.tim2_id;

                const cardBorder = hasWinner ? 'border-[#262626]' : 'border-[#2a2a2a] hover:border-neutral-500';

                // Render bulatan kecil indikator BO
                let boIndicators = '';
                if (m.bo_format > 1 && m.tim1_id && m.tim2_id) {
                    boIndicators = `<span class="text-[9px] lg:text-[10px] text-neutral-600 bg-neutral-900 border border-[#2a2a2a] px-1.5 py-0.5 rounded font-bold">BO${m.bo_format}</span>`;
                }

                html += `
                    <div ${this.isReadOnly() ? '' : ` data-on-click="Tournament.openSkorModal" data-on-click-args='${JSON.stringify([m.id]).split("'").join("&#39;")}'`}
                        class="bg-[#0a0a0a] border ${cardBorder} rounded-xl p-4 ${this.isReadOnly() ? '' : 'cursor-pointer hover:bg-[#0c0c0c]'} transition-all space-y-2.5">
                        <div class="flex items-center justify-between text-[10px] lg:text-xs text-neutral-600 font-mono">
                            <span>Match #${m.match_number}</span>
                            ${boIndicators}
                        </div>
                        <div class="space-y-1.5">
                            <!-- Team 1 row -->
                            <div class="flex justify-between items-center text-xs lg:text-base font-semibold ${isT1Winner ? 'text-neutral-100 font-extrabold' : (hasWinner ? 'text-neutral-500' : 'text-neutral-300')}">
                                <span class="truncate pr-2">${Utils.escapeHtml(t1)}</span>
                                <span class="font-mono text-sm lg:text-base">${s1}</span>
                            </div>
                            <!-- Team 2 row -->
                            <div class="flex justify-between items-center text-xs lg:text-base font-semibold ${isT2Winner ? 'text-neutral-100 font-extrabold' : (hasWinner ? 'text-neutral-500' : 'text-neutral-300')}">
                                <span class="truncate pr-2">${Utils.escapeHtml(t2)}</span>
                                <span class="font-mono text-sm lg:text-base">${s2}</span>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `
                    </div>
                </div>
            `;
        }

        html += `
            </div>
        `;
        container.innerHTML = html;
    },
    };
    window.__TM_TournamentParts.playoffs = playoffs;
})();
