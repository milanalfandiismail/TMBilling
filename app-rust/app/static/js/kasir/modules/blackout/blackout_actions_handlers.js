// app/static/js/kasir/modules/blackout/blackout_actions_handlers.js
(function () {
    window.__TM_BlackoutActionsParts = window.__TM_BlackoutActionsParts || {};
    Object.assign(window.__TM_BlackoutActionsParts, {
    async deteksi() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const thresholdSelect = document.getElementById('blackout-threshold');
        const threshold = thresholdSelect ? parseInt(thresholdSelect.value) : 60;
        try {
            const result = await API.blackout.deteksi(threshold);
            if (result.total > 0) {
                Toast.success(`✅ ${Utils.escapeHtml(result.message)}`);
                await this.loadDates();
                if (typeof Dashboard !== 'undefined') await Dashboard.load();
            } else {
                Toast.success('Tidak ada sesi blackout yang terdeteksi.');
            }
        } catch (err) {
            Toast.error('Deteksi Gagal: ' + err.message);
        }
    },

    async resolveMember(sesiId, username, sisa) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-400">Refund <span class="text-neutral-200 font-bold font-mono">${sisa} menit</span> ke member <span class="text-neutral-200 font-bold font-mono">"${username}"</span>?</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.blackout.resolveMember(sesiId);
                Toast.success('✅ Refund berhasil');
                await this.loadList(this.currentDate);
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    async resolveGuestSama(sesiId, namaGuest) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-400">Lanjutkan sesi <span class="text-neutral-200 font-bold font-mono">"${namaGuest}"</span> di PC yang sama?</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.blackout.resolveGuestSama(sesiId);
                Toast.success('✅ Sesi dilanjutkan');
                await this.loadList(this.currentDate);
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    async showLanjutModal(sesiId, namaGuest, pcGrup) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const grup = (pcGrup || 'reguler').toLowerCase();
        try {
            const data = await API.pc.list();
            const kosong = (data.pc_list || []).filter(p => (p.status || '').toLowerCase() === 'kosong' && (p.grup || '').toLowerCase() === grup);

            if (kosong.length === 0) {
                return Toast.error(`Tidak ada PC kosong di ${grup.toUpperCase()}`);
            }

            let cardsHtml = '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">';
            kosong.forEach(pc => {
                cardsHtml += `
                    <div class="pc-card-tujuan bg-[#050505] border border-[#1c1c1c] rounded p-2.5 sm:p-3 cursor-pointer hover:border-neutral-500 transition-colors text-center shadow-sm" data-pc-id="${pc.id}">
                        <div class="font-bold text-neutral-200 font-mono text-xs sm:text-sm">${Utils.escapeHtml(pc.kode)}</div>
                        <div class="text-[9px] sm:text-[10px] text-neutral-500 font-mono mt-0.5">${Utils.escapeHtml(pc.ip_address || '-')}</div>
                    </div>`;
            });
            cardsHtml += '</div>';

            Modal.show(`
                <div class="bg-[#0c0c0c] border border-[#262626] rounded-xl max-w-sm sm:max-w-md md:max-w-xl lg:max-w-2xl w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] md:w-full mx-auto max-h-[90vh] sm:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
                    <!-- Modal Header (Fixed / Sticky) -->
                    <div class="shrink-0 flex items-center justify-between p-3.5 sm:p-5 border-b border-[#1c1c1c] bg-[#0c0c0c]">
                        <div>
                            <h3 class="text-xs sm:text-sm font-bold text-neutral-100 uppercase tracking-wider">Pindahkan Sesi</h3>
                            <p class="text-[10px] sm:text-xs text-neutral-500 mt-0.5">Guest: ${Utils.escapeHtml(namaGuest)} &middot; ${Utils.escapeHtml((grup || '').toUpperCase())}</p>
                        </div>
                        <button  data-on-click="Modal.closeModal" class="text-neutral-400 hover:text-white p-1 rounded hover:bg-neutral-800 text-xl leading-none" title="Tutup">&times;</button>
                    </div>
                    <!-- Modal Body (Scrollable internal) -->
                    <div class="flex-1 overflow-y-auto p-3.5 sm:p-5 min-h-0">
                        ${cardsHtml}
                    </div>
                    <!-- Modal Footer (Fixed / Sticky - Always Visible) -->
                    <div class="shrink-0 flex justify-end p-3 sm:p-4 border-t border-[#1c1c1c] bg-[#080808]">
                        <button  data-on-click="Modal.closeModal" class="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#171717] border border-[#262626] hover:bg-[#222] text-neutral-300 hover:text-white text-xs font-bold rounded transition-colors shadow-sm">Batal</button>
                    </div>
                </div>
            `);

            document.querySelectorAll('.pc-card-tujuan').forEach(card => {
                card.addEventListener('click', async () => {
                    const pcId = card.getAttribute('data-pc-id');
                    if (pcId) {
                        Modal.closeModal();
                        try {
                            await API.blackout.resolveGuestLanjut(sesiId, parseInt(pcId));
                            Toast.success('✅ Sesi berhasil dipindahkan');
                            await this.loadList(this.currentDate);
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

    async resolveGuestTutup(sesiId, namaGuest) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-400">Tutup sesi untuk guest <span class="text-red-400 font-bold">"${Utils.escapeHtml(namaGuest)}"</span>?</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.blackout.resolveGuestTutup(sesiId);
                Toast.success('✅ Sesi ditutup');
                await this.loadList(this.currentDate);
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    async clearResolved() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!this.currentDate) return;
        const message = `<div class="text-center"><p class="text-xs sm:text-sm text-neutral-400 font-bold uppercase tracking-wider">Hapus semua data terselesaikan?</p><p class="text-[10px] sm:text-xs text-neutral-500 mt-1">Tanggal: ${this.currentDate}</p></div>`;
        Modal.confirm(message, async () => {
            try {
                await API.blackout.clearResolved(this.currentDate);
                Toast.success('✅ Data dibersihkan');
                await this.loadDates();
            } catch (err) {
                Toast.error(err.message);
            }
        });
    },

    async forceAllAndDetect() {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!confirm('⚠️ PERINGATAN: Tutup paksa semua sesi aktif?\n\nIni akan menutup semua sesi dan memindahkannya ke riwayat blackout.\n\nLanjutkan?')) return;

        try {
            const result = await API.blackout.forceAllAndDetect();
            Toast.success('✅ Grid shutdown dieksekusi');
            if (typeof Dashboard !== 'undefined') await Dashboard.load();
            await this.loadDates();
        } catch (err) {
            Toast.error('Gagal: ' + err.message);
        }
    },
    });
})();
