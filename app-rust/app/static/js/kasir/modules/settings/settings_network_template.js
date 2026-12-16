// SettingsNetwork — template whitelist IP
(function () {
    window.__TM_SettingsNetworkTemplate = {
    _renderWhitelistIP() {
        const target = document.getElementById('subtab-whitelist_ip');
        if (!target) return;
        if (target.dataset.rendered === 'true') return;
        target.dataset.rendered = 'true';

        target.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3 xl:gap-4 items-start">
            <!-- Kolom Kiri: Status & Akses Remote -->
            <div class="space-y-2.5 sm:space-y-3 xl:space-y-4">
                <!-- Status Toggle Card -->
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3 sm:p-3.5 xl:p-4 2xl:p-5">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                        <div class="min-w-0">
                            <h3 class="font-bold text-neutral-200 text-xs lg:text-sm xl:text-base 2xl:text-lg uppercase tracking-wider flex items-center gap-1.5">
                                <i class="fa-solid fa-shield-halved text-emerald-400 text-xs lg:text-sm xl:text-base 2xl:text-lg"></i>
                                <span>Status Whitelist IP</span>
                            </h3>
                            <p class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400 mt-0.5">Lindungi dashboard kasir &amp; batasi hak akses hanya untuk IP terdaftar</p>
                        </div>
                        <label class="relative inline-flex items-center cursor-pointer shrink-0" for="wlToggle">
                            <input type="checkbox" id="wlToggle" class="sr-only peer"  data-on-change="Settings._wlToggle" data-on-change-val="checked">
                            <div class="w-10 h-5 lg:w-11 lg:h-6 bg-neutral-700 peer-checked:bg-emerald-600 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 lg:after:h-5 lg:after:w-5 after:transition-all"></div>
                        </label>
                    </div>
                </div>

                <!-- Remote Access Card -->
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3 sm:p-3.5 xl:p-4 2xl:p-5 space-y-2.5 sm:space-y-3 xl:space-y-3.5">
                    <div class="flex items-center justify-between gap-2">
                        <h3 class="font-bold text-neutral-200 text-xs lg:text-sm xl:text-base 2xl:text-lg uppercase tracking-wider flex items-center gap-1.5 min-w-0 truncate">
                            <i class="fa-solid fa-link text-blue-400 text-xs lg:text-sm xl:text-base 2xl:text-lg"></i>
                            <span class="truncate">Akses HP &amp; Remote (via Tunnel)</span>
                        </h3>
                        <span class="px-1.5 sm:px-2 xl:px-2.5 2xl:px-3 py-0.5 xl:py-1 2xl:py-1.5 rounded text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0" title="Token dipakai HP untuk login ke billing">
                            Token Akses HP
                        </span>
                    </div>
                    <div>
                        <label for="wlPublicUrl" class="text-xs lg:text-xs xl:text-sm 2xl:text-base text-neutral-300 font-semibold block mb-1" title="Alamat domain/IP yang dipakai HP kasir untuk membuka halaman billing">Domain Publik</label>
                        <div class="flex flex-col sm:flex-row gap-1.5">
                            <input type="text" id="wlPublicUrl" placeholder="https://billing.warnetanda.com"
                                class="w-full sm:flex-1 min-w-0 px-2.5 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-3.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs xl:text-sm 2xl:text-base text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500 transition-colors font-mono">
                            <button  data-on-click="Settings._wlSavePublicUrl"
                                class="w-full sm:w-auto px-3 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-4 bg-neutral-100 hover:bg-neutral-200 text-black text-xs xl:text-sm 2xl:text-base font-bold rounded transition-colors shrink-0 active:scale-95 shadow-sm text-center">
                                Simpan
                            </button>
                        </div>
                        <p class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400 mt-1 font-normal font-sans">Contoh: https://billing.domainanda.com atau IP publik statis</p>
                    </div>
                    
                    <!-- QR Code & Token Box -->
                    <div class="bg-[#050505] border border-[#1c1c1c] rounded-lg overflow-hidden">
                        <div class="flex flex-col sm:flex-row">
                            <div class="p-3 sm:p-3.5 xl:p-4 flex flex-col items-center justify-center border-b sm:border-b-0 sm:border-r border-[#1c1c1c] bg-white shrink-0">
                                <div id="wlQRCode" class="w-[120px] h-[120px] sm:w-[130px] sm:h-[130px] xl:w-[140px] xl:h-[140px] flex items-center justify-center overflow-hidden"></div>
                            </div>
                            <div class="p-3 sm:p-3.5 xl:p-4 flex-1 flex flex-col justify-center gap-2 xl:gap-3 min-w-0">
                                <div class="min-w-0">
                                    <p class="text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm text-neutral-400 uppercase font-bold mb-1" title="Link lengkap (domain + token) untuk login HP kasir">Link Login HP</p>
                                    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                                        <code id="wlUrlDisplay" class="flex-1 bg-[#0a0a0a] border border-[#1c1c1c] rounded px-2.5 py-1.5 xl:py-2 2xl:py-2.5 text-xs xl:text-sm 2xl:text-base text-neutral-300 font-mono break-all min-w-0">-</code>
                                        <button  data-on-click="Settings._wlCopyUrl" class="w-full sm:w-auto shrink-0 p-2 sm:px-2.5 sm:py-1.5 xl:py-2 xl:px-3 2xl:py-2.5 2xl:px-4 bg-[#141414] hover:bg-[#202020] border border-[#252525] hover:border-neutral-500 rounded text-xs xl:text-sm 2xl:text-base text-neutral-300 transition-colors active:scale-95 shadow-sm text-center flex items-center justify-center gap-1.5" title="Salin URL Token">
                                            <i class="fa-solid fa-copy text-xs xl:text-sm 2xl:text-base"></i>
                                            <span class="sm:hidden font-sans font-semibold">Salin URL</span>
                                        </button>
                                    </div>
                                </div>
                                <div class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400 font-mono truncate">Token: <code id="wlTokenMasked" class="text-neutral-300">-</code></div>
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center gap-2 pt-1">
                        <button  data-on-click="Settings._wlRegenerate" class="w-full sm:w-auto px-3 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded text-xs xl:text-sm 2xl:text-base text-red-400 transition-colors font-bold inline-flex items-center justify-center gap-1.5 active:scale-95">
                            <i class="fa-solid fa-arrows-rotate text-[11px] xl:text-xs 2xl:text-sm"></i>
                            <span>Regenerate Token</span>
                        </button>
                    </div>
                    <p class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400">⚠️ Token lama otomatis tidak berlaku dan semua sesi HP yang sedang aktif akan logout.</p>
                </div>
            </div>

            <!-- Kolom Kanan: Tambah IP & Daftar IP -->
            <div class="space-y-2.5 sm:space-y-3 xl:space-y-4 min-w-0">
                <!-- Tambah IP Card -->
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3 sm:p-3.5 xl:p-4 2xl:p-5">
                    <h3 class="font-bold text-neutral-200 text-xs lg:text-sm xl:text-base 2xl:text-lg uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                        <i class="fa-solid fa-plus text-emerald-400 text-xs lg:text-sm xl:text-base 2xl:text-lg"></i>
                        <span>Tambah IP Baru</span>
                    </h3>
                    <div class="flex flex-col sm:flex-row gap-2">
                        <label for="wlNewIp" class="sr-only">Alamat IP Baru</label>
                        <input type="text" id="wlNewIp" placeholder="Contoh: 192.168.1.30"
                            class="w-full sm:flex-1 min-w-0 px-2.5 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-3.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs xl:text-sm 2xl:text-base text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500 font-mono">
                        <label for="wlNewLabel" class="sr-only">Label IP Baru (Opsional)</label>
                        <input type="text" id="wlNewLabel" placeholder="Label (opsional)"
                            class="w-full sm:w-44 xl:w-48 min-w-0 px-2.5 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-3.5 bg-[#050505] border border-[#1c1c1c] rounded text-xs xl:text-sm 2xl:text-base text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500">
                        <button  data-on-click="Settings._wlAddIp" class="w-full sm:w-auto px-3 py-1.5 xl:py-2 2xl:py-2.5 2xl:px-4 bg-neutral-100 hover:bg-neutral-200 text-black text-xs xl:text-sm 2xl:text-base font-bold rounded transition-colors shrink-0 active:scale-95 shadow-sm text-center">Tambah</button>
                    </div>
                    <p class="text-[10px] sm:text-xs xl:text-xs 2xl:text-sm text-neutral-400 mt-1.5 font-normal font-sans">Format IPv4 valid (contoh: 192.168.1.50) dan label pengenal opsional</p>
                </div>

                <!-- Daftar IP Card -->
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-3 sm:p-3.5 xl:p-4 2xl:p-5">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="font-bold text-neutral-200 text-xs lg:text-sm xl:text-base 2xl:text-lg uppercase tracking-wider flex items-center gap-1.5">
                            <i class="fa-solid fa-list-check text-neutral-400 text-xs lg:text-sm xl:text-base 2xl:text-lg"></i>
                            <span>Daftar IP Terdaftar</span>
                        </h3>
                        <span class="px-1.5 sm:px-2 xl:px-2.5 2xl:px-3 py-0.5 xl:py-1 2xl:py-1.5 rounded text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm font-semibold bg-neutral-800 text-neutral-300">
                            <span id="wlCount">0</span> IP
                        </span>
                    </div>
                    <div class="border border-[#1c1c1c] rounded bg-[#050505] overflow-hidden">
                        <div id="wl-table-wrap" class="overflow-x-auto scrollbar-thin lg:overflow-visible">
                            <table class="w-full text-left text-xs xl:text-sm 2xl:text-base border-collapse table-auto sm:table-fixed lg:table-fixed lg:min-w-0 min-w-[310px] sm:min-w-0">
                                <colgroup>
                                    <col class="lg:w-[28%]">
                                    <col class="lg:w-[34%]">
                                    <col class="lg:w-[24%]">
                                    <col class="lg:w-[14%]">
                                </colgroup>
                                <thead class="text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm text-neutral-400 uppercase font-bold bg-[#0c0c0c] sticky top-0 z-10 border-b border-[#1c1c1c]">
                                    <tr>
                                        <th class="py-2.5 px-2.5 sm:px-3 w-auto min-w-[105px]">IP Address</th>
                                        <th class="py-2.5 px-2 sm:px-3 w-auto">Label</th>
                                        <th class="py-2.5 px-2 sm:px-3 w-20 sm:w-24 whitespace-nowrap">Ditambahkan</th>
                                        <th class="py-2.5 px-2 sm:px-3 w-10 sm:w-12 text-right whitespace-nowrap">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody id="wlTableBody" class="divide-y divide-[#191919]"></tbody>
                            </table>
                        </div>
                    </div>
                    <div id="wlEmpty" class="text-center py-6 text-neutral-500 text-xs xl:text-sm 2xl:text-base hidden">Belum ada IP yang terdaftar.</div>
                </div>
            </div>
        </div>`;
    }
    };
})();
