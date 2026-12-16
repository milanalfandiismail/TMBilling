// app/static/js/kasir/modules/dashboard/dashboard_actions.js

(function () {
    window.__TM_DashboardParts = window.__TM_DashboardParts || {};
    Object.assign(window.__TM_DashboardParts, {
    async pindahPc(sesiId, tipe, pcGrup) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        try {
            const data = await API.pc.list();
            const kosong = (data.pc_list || []).filter(p => p.status === 'kosong' && p.grup === pcGrup);

            if (kosong.length === 0) {
                Toast.error(`Tidak ada PC kosong di ${pcGrup.toUpperCase()}`);
                return;
            }

            let cardsHtml = '<div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[50vh] overflow-y-auto p-2 scrollbar-mono">';
            kosong.forEach(pc => {
                cardsHtml += `
                    <div class="pc-card-tujuan bg-[#050505] border border-[#1c1c1c] rounded p-3 cursor-pointer hover:border-neutral-500 transition-colors text-center"
                         data-pc-kode="${pc.kode}">
                        <div class="font-bold text-neutral-200 font-mono text-xs lg:text-base">${pc.kode}</div>
                    </div>
                `;
            });
            cardsHtml += '</div>';

            const modalHtml = `
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-6 max-w-2xl w-full">
                    <div class="flex items-center justify-between mb-4 pb-4 border-b border-[#1c1c1c]">
                        <div>
                            <h3 class="text-xs lg:text-base font-bold text-neutral-200 uppercase tracking-wider">Pindah Sesi</h3>
                            <p class="text-[9px] lg:text-base text-neutral-500 mt-1">Pilih PC tujuan di grup ${pcGrup.toUpperCase()}</p>
                        </div>
                        <button  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-neutral-300 text-xl leading-none">&times;</button>
                    </div>
                    ${cardsHtml}
                    <div class="flex justify-end mt-4">
                        <button  data-on-click="Modal.closeModal" class="px-4 py-2 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-400 text-xs lg:text-base font-bold rounded transition-colors">Batal</button>
                    </div>
                </div>
            `;
            Modal.show(modalHtml);

            document.querySelectorAll('.pc-card-tujuan').forEach(card => {
                card.addEventListener('click', async () => {
                    const pcKode = card.getAttribute('data-pc-kode');
                    if (pcKode) {
                        Modal.closeModal();
                        try {
                            await API.sesi.pindahPC(sesiId, pcKode);
                            Toast.success(`Sesi dipindah ke ${pcKode}`);
                            this.load();
                        } catch (err) {
                            Toast.error(err.message);
                        }
                    }
                });
            });
        } catch (err) {
            Toast.error('Gagal memuat daftar PC');
        }
    },

    async updateStats() {
        try {
            const statActive = document.getElementById('stat-active');
            const statAvailable = document.getElementById('stat-available');
            const statDisconnected = document.getElementById('stat-disconnected');
            const statIncome = document.getElementById('stat-income');

            if (!statActive && !statAvailable && !statDisconnected && !statIncome) {
                return;
            }

            let activeCount = 0;
            let availableCount = 0;
            let disconnectedCount = 0;

            if (this.lastData && this.lastData.pc_list) {
                this.lastData.pc_list.forEach(pc => {
                    if (pc.status === 'terpakai') {
                        activeCount++;
                    }
                    if (pc.status_koneksi === 'online' && pc.status === 'kosong') {
                        availableCount++;
                    }
                    if (pc.status_koneksi === 'no_heartbeat' || (pc.status === 'terpakai' && pc.status_koneksi === 'offline')) {
                        disconnectedCount++;
                    }
                });
            }

            if (statActive) statActive.innerText = activeCount;
            if (statAvailable) statAvailable.innerText = availableCount;
            if (statDisconnected) statDisconnected.innerText = disconnectedCount;
            if (statIncome) statIncome.innerText = Utils.formatRupiah((this.lastData && this.lastData.omzet_hari_ini) || 0);
        } catch (err) {
            console.error('Stats error:', err);
        }
    },

    updateTime() {
        const container = document.querySelector('[data-timezone]');
        const runtime = window.__tmTz || {};
        const tz = runtime.name || container?.dataset?.timezone || 'Asia/Makassar';
        const tzLabel = runtime.label || container?.dataset?.timezoneLabel || 'WITA';
        const opts = { hour: '2-digit', minute: '2-digit', timeZone: tz };
        const dateOpts = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz };
        const now = new Date();
        const timeStr = now.toLocaleTimeString('id-ID', opts);
        const dateStr = now.toLocaleDateString('id-ID', dateOpts);
        const timeEl = document.getElementById('current-time');
        const dateEl = document.getElementById('current-date');
        if (timeEl) timeEl.innerText = `${timeStr} ${tzLabel}`;
        if (dateEl) dateEl.innerText = dateStr;
    },

    async logoutAdmin(pcId, sesiId = null) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        Modal.confirm('<div class="text-center"><p class="text-xs lg:text-base text-neutral-400 font-bold uppercase tracking-wider">Tutup Sesi Admin?</p><p class="text-[10px] lg:text-base text-neutral-500 mt-1">Akses mode admin pada PC ini akan dicabut dan PC dikunci kembali ke mode Kiosk.</p></div>', async () => {
            try {
                if (sesiId) {
                    await API.sesi.tutup(sesiId);
                }
                const res = await API.request(`/api/v1/kasir/pc/reset-admin/${pcId}`, {
                    method: 'POST'
                });
                if (res && res.error) throw new Error(res.error);
                Toast.success('Sesi admin berhasil ditutup & PC dikunci');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal menutup sesi admin');
            }
        });
    },

    async clearSesiSystem(pcId, sesiId = null) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        Modal.confirm(`
            <div class="text-center">
                <p class="text-xs lg:text-base text-indigo-400 font-bold uppercase tracking-wider">Clear Sesi System?</p>
                <p class="text-[10px] lg:text-base text-neutral-400 mt-1">Sesi system darurat pada PC ini akan dibersihkan dan PC dikembalikan ke mode Kiosk (Terkunci).</p>
            </div>
        `, async () => {
            try {
                if (sesiId) {
                    await API.sesi.tutup(sesiId);
                }
                const res = await API.request(`/api/v1/kasir/pc/reset-admin/${pcId}`, {
                    method: 'POST'
                });
                if (res && res.error) throw new Error(res.error);
                Toast.success('Sesi system berhasil dibersihkan & PC dikunci');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal membersihkan sesi system');
            }
        });
    },


    async wolSingle(pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        try {
            const result = await API.pc.wol([pcId]);
            const ok = result.result?.success || [];
            const errs = result.result?.errors || [];
            if (ok.length > 0) {
                Toast.success(`🟢 Magic Packet dikirim ke <strong>${ok.join(', ')}</strong>`);
            }
            if (errs.length > 0) {
                Toast.error(errs.map(e => e.error).join('<br>'));
            }
        } catch (err) {
            Toast.error(err.message);
        }
    },
    });
})();
