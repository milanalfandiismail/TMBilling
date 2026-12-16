// app/static/js/kasir/modules/dashboard/dashboard_process_monitor_action.js

(function () {
    window.__TM_DashboardProcessMonitorParts = window.__TM_DashboardProcessMonitorParts || {};
    Object.assign(window.__TM_DashboardProcessMonitorParts, {
    async killProcess(pcId, name) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-[60] flex items-center justify-center bg-black/90';
        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        overlay.innerHTML = `
            <div class="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-sm flex flex-col overflow-hidden shadow-2xl">
                <div class="p-6 text-center">
                    <div class="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                        </svg>
                    </div>
                    <p class="text-xs lg:text-base text-neutral-200 font-bold uppercase tracking-wider mb-2">Akhiri Proses?</p>
                    <p class="text-[10px] lg:text-sm text-neutral-500">Apakah Anda yakin ingin menghentikan paksa proses <strong class="text-red-400 font-mono">${name}</strong> di PC client?</p>
                </div>
                <div class="p-4 border-t border-[#2a2a2a] flex items-center justify-end gap-3 bg-[#0a0a0a]">
                    <button id="btn-cancel-kill" class="px-4 py-2 text-xs lg:text-sm font-bold text-neutral-400 hover:text-white transition-colors">Batal</button>
                    <button id="btn-confirm-kill" class="px-4 py-2 bg-red-950/80 hover:bg-red-900 border border-red-800 hover:border-red-700 text-red-200 text-xs lg:text-sm font-bold rounded-lg transition-all uppercase tracking-wider">Ya, Akhiri</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const closeConfirm = () => {
            overlay.classList.add('fade-out');
            setTimeout(() => overlay.remove(), 200);
        };

        document.getElementById('btn-cancel-kill').onclick = closeConfirm;
        document.getElementById('btn-confirm-kill').onclick = async () => {
            closeConfirm();
            try {
                const json = await window.API.monitor.processesKill(pcId, name);
                if (!json.success) throw new Error(json.error);
                Toast.success(`Perintah mengakhiri '${name}' berhasil dikirim!`);
                this.loadProcesses(pcId, true, true);
            } catch (err) {
                console.error('[DashboardProcessMonitor] Kill process error:', err);
                Toast.error(err.message || 'Gagal mengirim perintah kill process');
            }
        };
    },
    });
})();
