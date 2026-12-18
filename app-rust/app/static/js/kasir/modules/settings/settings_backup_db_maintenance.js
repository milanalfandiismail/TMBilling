// app/static/js/kasir/modules/settings/settings_backup_db_maintenance.js
(function () {
    const parts = window.__TM_SettingsBackupDbParts = window.__TM_SettingsBackupDbParts || {};
    parts.maintenance = {
    async executeDbMaintenance() {
        const retentionInput = document.getElementById('db-retention-months');
        const retentionMonths = retentionInput ? parseInt(retentionInput.value, 10) : 6;
        const cutoffStr = this.updateCutoffDateDisplay(retentionMonths);

        const modalContent = `
            <div class="bg-[#111] border border-[#262626] rounded-xl p-5 sm:p-6 max-w-md w-full space-y-4">
                <div class="flex items-center gap-3 border-b border-[#222] pb-3">
                    <div class="w-10 h-10 rounded bg-amber-950/40 border border-amber-800/50 flex items-center justify-center text-amber-400 shrink-0">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-sm sm:text-base font-bold text-neutral-100 uppercase tracking-wider">Konfirmasi Pembersihan</h3>
                        <p class="text-xs text-neutral-400">Pembersihan data histori &amp; optimasi VACUUM</p>
                    </div>
                </div>

                <div class="space-y-3 text-xs text-neutral-300">
                    <p>Anda akan membersihkan riwayat operasional yang berumur lebih dari <strong class="text-white font-bold underline underline-offset-2">${retentionMonths} Bulan</strong> (sebelum ${cutoffStr}).</p>
                    
                    <div class="p-3 bg-[#080808] border border-[#1c1c1c] rounded space-y-2 text-[11px]">
                        <div class="flex items-center gap-2 text-emerald-400">
                            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                            <span>Cadangan otomatis disimpan di <strong>backups/archive/</strong></span>
                        </div>
                        <div class="flex items-center gap-2 text-emerald-400">
                            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                            <span>Saldo &amp; data member <strong>100% aman (tidak disentuh)</strong></span>
                        </div>
                    </div>

                    <label class="flex items-start gap-2 pt-1 cursor-pointer select-none">
                        <input type="checkbox" id="db-confirm-check" class="mt-0.5 rounded bg-[#171717] border-[#333] text-white focus:ring-0">
                        <span class="text-neutral-300 text-[11px]">Saya memahami bahwa data sebelum tanggal tersebut akan diarsipkan &amp; dibersihkan.</span>
                    </label>
                </div>

                <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#222]">
                    <button type="button"  data-on-click="Modal.closeModal" class="px-3.5 py-1.5 rounded text-xs text-neutral-400 hover:text-white bg-[#171717] hover:bg-[#222] transition-colors">
                        Batalkan
                    </button>
                    <button type="button" id="btn-do-purge"  data-on-click="Settings.startPurgeProcess" data-on-click-args='${JSON.stringify([retentionMonths]).split("'").join("&#39;")}' disabled class="px-4 py-1.5 rounded text-xs font-bold bg-neutral-600 text-neutral-300 cursor-not-allowed transition-all flex items-center gap-1.5">
                        <span>Ya, Mulai Pembersihan</span>
                    </button>
                </div>
            </div>
        `;

        Modal.show(modalContent);
        setTimeout(() => {
            const check = document.getElementById('db-confirm-check');
            const btn = document.getElementById('btn-do-purge');
            if (check && btn) {
                check.addEventListener('change', () => {
                    btn.disabled = !check.checked;
                    if (check.checked) {
                        btn.className = 'px-4 py-1.5 rounded text-xs font-bold bg-neutral-200 text-black hover:bg-neutral-300 transition-all flex items-center gap-1.5 shadow-sm';
                    } else {
                        btn.className = 'px-4 py-1.5 rounded text-xs font-bold bg-neutral-600 text-neutral-300 cursor-not-allowed transition-all flex items-center gap-1.5';
                    }
                });
            }
        }, 50);
    },
    };
})();
