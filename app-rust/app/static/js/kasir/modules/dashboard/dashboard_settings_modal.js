// app/static/js/kasir/modules/dashboard/dashboard_settings_modal.js

(function () {
    window.__TM_DashboardParts = window.__TM_DashboardParts || {};
    Object.assign(window.__TM_DashboardParts, {
    showSettingsModal() {
        const nicDropEnabled = localStorage.getItem('dashboard_nic_drop_detection') !== 'false';
        const currentInterval = this.getRefreshInterval();

        const pollButtons = [
            { ms: 1000, label: '⚡ 1 Detik', sub: '(Realtime)', subClass: 'text-emerald-400' },
            { ms: 2000, label: '🚀 2 Detik', sub: 'Cepat', subClass: 'text-neutral-500' },
            { ms: 3000, label: '⏱️ 3 Detik', sub: 'Sedang', subClass: 'text-neutral-500' },
            { ms: 5000, label: '🐢 5 Detik', sub: 'Santai', subClass: 'text-neutral-500' }
        ].map(item => {
            const isActive = item.ms === currentInterval;
            const activeClasses = isActive
                ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300 shadow-md shadow-emerald-950/20"
                : "border-[#1c1c1c] bg-[#141414] text-neutral-400 hover:border-neutral-500";
            return `
                <button type="button"  data-on-click="Dashboard.setPollingInterval" data-on-click-args='${JSON.stringify([item.ms]).split("'").join("&#39;")}' id="btn-poll-${item.ms}"
                    class="px-3 sm:px-3.5 py-2.5 sm:py-3 rounded border text-xs sm:text-sm lg:max-xl:text-xs xl:text-base font-semibold transition-all text-center flex flex-col items-center justify-center gap-0.5 ${activeClasses}">
                    <span class="font-bold">${item.label}</span>
                    <span class="text-[9px] sm:text-[11px] ${item.subClass} font-mono font-normal">${item.sub}</span>
                </button>
            `;
        }).join('');

        const html = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-5 sm:p-6 md:p-7 max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl 2xl:max-w-3xl w-[95vw] sm:w-[calc(100%-2rem)] md:w-full shadow-2xl relative flex flex-col my-auto space-y-4 sm:space-y-5 lg:space-y-6">
                <!-- Header (Fixed) -->
                <div class="flex items-center justify-between pb-3.5 sm:pb-4 lg:pb-5 border-b border-[#1c1c1c] shrink-0">
                    <div class="flex items-center gap-3 sm:gap-3.5">
                        <div class="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                            <svg class="w-5 h-5 sm:w-6 sm:h-6 text-neutral-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            </svg>
                        </div>
                        <div>
                            <h3 class="text-xs lg:max-xl:text-lg xl:text-[22px] font-bold text-neutral-200 uppercase tracking-wider">Pengaturan Dashboard</h3>
                            <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 mt-0.5">Konfigurasi visual, alert hardware, dan interval update</p>
                        </div>
                    </div>
                    <button  data-on-click="Modal.closeModal"
                        class="text-neutral-500 hover:text-neutral-300 transition-colors">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>

                <!-- Body Options -->
                <div class="space-y-3.5 sm:space-y-4 lg:space-y-5">
                    <!-- Opsi 1: Deteksi LAN Drop -->
                    <div class="p-3.5 sm:p-4 lg:p-5 bg-[#050505] border border-[#1c1c1c] rounded space-y-2 sm:space-y-2.5">
                        <div class="flex items-center justify-between">
                            <label for="setting-nic-drop-toggle" class="font-bold text-neutral-200 cursor-pointer flex items-center gap-2 select-none text-xs sm:text-sm lg:max-xl:text-xs xl:text-base uppercase tracking-wider">
                                <span>🌐</span> Deteksi LAN Drop (&lt; 1 Gbps)
                            </label>
                            <label class="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" id="setting-nic-drop-toggle" class="sr-only peer" ${nicDropEnabled ? 'checked' : ''}  data-on-change="Dashboard.toggleNicDropDetection" data-on-change-val="checked">
                                <div class="w-10 h-5 sm:w-11 sm:h-6 bg-[#171717] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-black after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-100 after:rounded-full after:h-4 after:w-4 sm:after:h-5 sm:after:w-5 after:transition-all peer-checked:bg-neutral-100 peer-checked:after:bg-black"></div>
                            </label>
                        </div>
                        <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 leading-relaxed">
                            Menampilkan badge peringatan kuning/merah jika kecepatan LAN turun ke 100 Mbps / 10 Mbps. Matikan opsi ini jika warnet Anda menggunakan kabel Cat 5 atau switch 100 Mbps.
                        </p>
                    </div>

                    <!-- Opsi 2: Interval Polling -->
                    <div class="p-3.5 sm:p-4 lg:p-5 bg-[#050505] border border-[#1c1c1c] rounded space-y-2 sm:space-y-2.5">
                        <label class="block font-bold text-neutral-200 select-none flex items-center gap-2 text-xs sm:text-sm lg:max-xl:text-xs xl:text-base uppercase tracking-wider">
                            <svg class="w-4 h-4 text-neutral-400 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            Interval Refresh Real-time
                        </label>
                        <p class="text-[9px] lg:max-xl:text-xs xl:text-base text-neutral-500 leading-relaxed mb-2">
                            Frekuensi update serentak data PC, status shift kasir, dan omzet di layar kasir.
                        </p>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                            ${pollButtons}
                        </div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="flex justify-end pt-3 sm:pt-4 border-t border-[#1c1c1c]">
                    <button  data-on-click="Modal.closeModal"
                        class="px-4 lg:max-xl:px-5 xl:px-6 py-2 lg:max-xl:py-2.5 xl:py-2.5 bg-neutral-100 hover:bg-neutral-200 text-black text-xs lg:max-xl:text-xs xl:text-base font-bold rounded transition-colors uppercase tracking-wider">
                        Selesai
                    </button>
                </div>
            </div>
        `;

        if (typeof Modal !== 'undefined' && Modal.show) {
            Modal.show(html, null, { disableBackdropClose: false });
        }
    },
    });
})();
