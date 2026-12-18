(function () {
    const ns = window.__TM_ModalCore = window.__TM_ModalCore || {};
    ns.remoteHtml = function (pc) {
        return `<div id="view-remote-client" class="hidden flex-1 flex flex-col overflow-hidden">
                        <div class="px-6 py-3 border-b border-[#1c1c1c] flex items-center justify-between">
                            <button  data-on-click="DashboardDetailModal.stopRemote" data-on-click-args='${JSON.stringify([pc.id]).split("'").join("&#39;")}' class="text-xs lg:text-base text-neutral-400 hover:text-neutral-200 font-bold transition-colors">&larr; Kembali / Tutup</button>
                            <div class="flex items-center gap-2">
                                <span id="modal-vnc-status-badge" class="px-2 py-1 rounded text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700">Terputus</span>
                                <span id="modal-vnc-resolution" class="text-xs lg:text-base text-neutral-500 font-mono hidden">0 × 0 (FIT)</span>
                            </div>
                        </div>
                        <div id="modal-vnc-container" tabindex="0" class="relative w-full aspect-video bg-black overflow-hidden flex items-center justify-center outline-none focus:ring-1 focus:ring-neutral-700">
                            <div id="modal-vnc-screen" class="w-full h-full flex items-center justify-center"></div>
                            <div id="modal-vnc-loading" class="absolute inset-0 bg-black/90 flex flex-col items-center justify-center gap-3 z-20 hidden">
                                <svg class="animate-spin h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span class="text-xs lg:text-sm text-neutral-400 font-mono uppercase tracking-wider">Menghubungkan ke PC Client...</span>
                            </div>
                            <div id="modal-vnc-placeholder" class="absolute inset-0 flex flex-col items-center justify-center bg-[#070707] text-neutral-500 space-y-3 z-10 p-4 text-center">
                                <svg class="w-12 h-12 stroke-neutral-700" fill="none" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <p class="text-xs lg:text-base font-semibold text-neutral-400">Klik "Hubungkan" untuk memulai Sesi Remote Control PC ${pc.kode}</p>
                                <button  data-on-click="DashboardDetailModal.startRemote" data-on-click-args='${JSON.stringify([pc.id, pc.kode]).split("'").join("&#39;")}' id="modal-vnc-connect-btn" class="px-4 py-2 bg-neutral-100 hover:bg-white text-black text-xs lg:text-sm font-bold rounded transition-colors flex items-center gap-1">
                                    <span>▶</span> Hubungkan
                                </button>
                            </div>
                        </div>

                        <!-- Virtual QWERTY Keyboard Dock -->
                        <div id="modal-vnc-virtual-keyboard" class="hidden bg-[#0a0a0a] border-t border-[#1c1c1c] p-2 md:p-2.5 space-y-2 shrink-0 select-none">
                            <div class="flex items-center justify-between border-b border-[#1c1c1c] pb-1.5">
                                <div class="flex items-center gap-1.5">
                                    <button  data-on-click="DashboardDetailModal.switchKeyboardLayout" data-on-click-args='${JSON.stringify(["letters"]).split("'").join("&#39;")}' id="modal-kb-tab-letters" class="px-3 py-1 text-[10px] font-bold rounded bg-neutral-200 text-black transition-colors">Abc</button>
                                    <button  data-on-click="DashboardDetailModal.switchKeyboardLayout" data-on-click-args='${JSON.stringify(["symbols"]).split("'").join("&#39;")}' id="modal-kb-tab-symbols" class="px-3 py-1 text-[10px] font-bold rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:bg-[#222] transition-colors">123 / Simbol</button>
                                    <button  data-on-click="DashboardDetailModal.switchKeyboardLayout" data-on-click-args='${JSON.stringify(["function"]).split("'").join("&#39;")}' id="modal-kb-tab-function" class="px-3 py-1 text-[10px] font-bold rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:bg-[#222] transition-colors">Fn</button>
                                </div>
                                <div class="flex items-center gap-1">
                                    <button  data-on-click="DashboardDetailModal.toggleVirtualKeyboard" class="px-2.5 py-1 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-300 text-[10px] font-bold rounded transition-colors">Tutup</button>
                                </div>
                            </div>
                            <div id="modal-kb-keys-grid" class="flex flex-col gap-1 w-full font-mono"></div>
                            <div class="flex items-center justify-between gap-3 border-t border-[#1c1c1c] pt-2">
                                <div class="flex items-center gap-1 flex-1">
                                    <button id="modal-key-ctrl"  data-on-click="DashboardDetailModal.toggleModifier" data-on-click-args='${JSON.stringify(["Ctrl"]).split("'").join("&#39;")}' class="flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors">Ctrl</button>
                                    <button id="modal-key-alt"  data-on-click="DashboardDetailModal.toggleModifier" data-on-click-args='${JSON.stringify(["Alt"]).split("'").join("&#39;")}' class="flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors">Alt</button>
                                    <button id="modal-key-win"  data-on-click="DashboardDetailModal.toggleModifier" data-on-click-args='${JSON.stringify(["Win"]).split("'").join("&#39;")}' class="flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors">Win</button>
                                    <button id="modal-key-shift"  data-on-click="DashboardDetailModal.toggleModifier" data-on-click-args='${JSON.stringify(["Shift"]).split("'").join("&#39;")}' class="flex-1 py-1.5 bg-[#171717] border border-[#262626] text-neutral-400 text-[10px] font-bold rounded transition-colors">Shift</button>
                                </div>
                                <div class="flex items-center gap-2 shrink-0">
                                    <div class="flex items-center gap-0.5">
                                        <button  data-on-click="DashboardDetailModal.sendSpecialKey" data-on-click-args='[0xff51]' class="w-8 py-1.5 bg-[#1c1c1c] hover:bg-[#252525] text-neutral-300 text-center rounded text-xs">◀</button>
                                        <div class="flex flex-col gap-0.5">
                                            <button data-on-click="DashboardDetailModal.sendSpecialKey" data-on-click-args='[0xff52]' class="w-8 py-1 bg-[#1c1c1c] hover:bg-[#252525] text-neutral-300 text-center rounded text-[10px]">▲</button>
                                            <button  data-on-click="DashboardDetailModal.sendSpecialKey" data-on-click-args='[0xff54]' class="w-8 py-1 bg-[#1c1c1c] hover:bg-[#252525] text-neutral-300 text-center rounded text-[10px]">▼</button>
                                        </div>
                                        <button data-on-click="DashboardDetailModal.sendSpecialKey" data-on-click-args='[0xff53]' class="w-8 py-1.5 bg-[#1c1c1c] hover:bg-[#252525] text-neutral-300 text-center rounded text-xs">▶</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Modal VNC Clipboard Drawer -->
                        <div id="modal-vnc-clipboard-drawer" class="hidden p-3 bg-[#0a0a0a] border-t border-[#1c1c1c] space-y-2.5 select-text">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-neutral-200 uppercase tracking-wider flex items-center gap-1.5">
                                    <span>📋</span> Clipboard Remote Host ${pc.kode}
                                </span>
                                <div class="flex items-center gap-2">
                                    <span class="text-[10px] text-neutral-400 hidden sm:inline">💡 Shortcut <b>Ctrl+C</b> & <b>Ctrl+V</b> aktif otomatis</span>
                                    <button  data-on-click="DashboardDetailModal.toggleClipboardModal" class="text-[10px] text-neutral-400 hover:text-neutral-200">✕ Tutup</button>
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div class="space-y-1.5">
                                    <div class="flex items-center justify-between text-[10px] text-neutral-400 font-semibold">
                                        <span>⬆️ Kirim ke Remote Host</span>
                                        <button  data-on-click="DashboardDetailModal.pasteHostToInput" class="text-emerald-400 hover:underline">Tempel dari Host</button>
                                    </div>
                                    <textarea id="modal-vnc-clip-send" rows="2" placeholder="Ketik atau tempel teks untuk dikirim ke Remote Host..." class="w-full p-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-neutral-200 font-mono resize-none focus:outline-none focus:border-neutral-500"></textarea>
                                    <button  data-on-click="DashboardDetailModal.sendClipboardToRemote" class="w-full py-1.5 bg-neutral-100 hover:bg-neutral-200 text-black text-xs font-bold rounded transition-colors flex items-center justify-center gap-1.5">
                                        <span>🚀</span> Kirim ke Remote Host
                                    </button>
                                </div>
                                <div class="space-y-1.5">
                                    <div class="flex items-center justify-between text-[10px] text-neutral-400 font-semibold">
                                        <span>⬇️ Ambil dari Remote Host</span>
                                    </div>
                                    <textarea id="modal-vnc-clip-rec" rows="2" readonly placeholder="Teks yang disalin di Remote Host..." class="w-full p-2 bg-[#050505] border border-[#1c1c1c] rounded text-xs text-emerald-400 font-mono resize-none focus:outline-none"></textarea>
                                    <button  data-on-click="DashboardDetailModal.copyReceivedToHost" class="w-full py-1.5 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-300 text-xs font-bold rounded transition-colors flex items-center justify-center gap-1.5">
                                        <span>📋</span> Ambil & Salin ke Clipboard Host/HP
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Footer Control Bar -->
                        <div class="p-3 bg-[#0a0a0a] border-t border-[#1a1a1a] flex flex-wrap gap-2 items-center justify-between">
                            <div class="flex gap-2">
                                <button id="modal-vnc-scale-btn"  data-on-click="DashboardDetailModal.toggleScale" class="px-3 py-1.5 bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 text-xs font-bold rounded hover:bg-emerald-900/40 transition-colors">
                                    <span id="modal-vnc-scale-label">Fit Layar</span>
                                </button>
                                <button id="modal-vnc-keyboard-btn"  data-on-click="DashboardDetailModal.toggleVirtualKeyboard" class="px-3 py-1.5 bg-[#171717] border border-[#262626] text-neutral-300 text-xs font-bold rounded hover:bg-[#222] transition-colors opacity-40 cursor-not-allowed">
                                    ⌨️ Keyboard
                                </button>
                                <button id="modal-vnc-clip-btn"  data-on-click="DashboardDetailModal.toggleClipboardModal" class="px-3 py-1.5 bg-[#171717] border border-[#262626] text-neutral-300 text-xs font-bold rounded hover:bg-[#222] transition-colors opacity-40 cursor-not-allowed" title="Sinkronisasi Clipboard">
                                    📋 Clipboard
                                </button>
                                <button  data-on-click="DashboardDetailModal.toggleFullscreen" class="px-3 py-1.5 bg-[#171717] border border-[#262626] text-neutral-300 text-xs font-bold rounded hover:bg-[#222] transition-colors">
                                    Fullscreen
                                </button>
                            </div>
                            <div class="flex gap-2">
                                <button  data-on-click="DashboardDetailModal.disconnectRemote" data-on-click-args='${JSON.stringify([pc.id]).split("'").join("&#39;")}' id="modal-vnc-disconnect-btn" class="px-4 py-1.5 bg-red-950/40 border border-red-800/60 text-red-400 text-xs font-bold rounded hover:bg-red-900/40 transition-colors hidden">
                                    Putuskan
                                </button>
                                <button  data-on-click="DashboardDetailModal.stopRemote" data-on-click-args='${JSON.stringify([pc.id]).split("'").join("&#39;")}' class="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold rounded transition-colors">
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>

                    `;
    };
})();
