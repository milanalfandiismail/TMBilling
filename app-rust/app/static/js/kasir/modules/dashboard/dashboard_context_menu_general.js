(function(){
    window.__TM_DashboardContextMenu = window.__TM_DashboardContextMenu || {};

    window.__TM_DashboardContextMenu.renderGeneral = function(menu, pcId, pc, isAdminMode, hasMac, hasSesi) {
            menu.innerHTML = `
                <div class="px-4 py-2 border-b border-[#222] mb-1">
                    <div class="text-xs lg:text-base font-bold text-neutral-200 font-mono">${Utils.escapeHtml(pc.kode)}</div>
                    <div class="text-[10px] lg:text-base text-neutral-500 font-mono">${pc.ip_address || 'Tidak ada IP'}</div>
                </div>

                <button class="ctx-item w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.showDetail", [pcId]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <span>Detail PC</span>
                </button>

                ${!pc.sesi_detail && !isAdminMode ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["BukaModal.open", [Utils.escapeHtml(pc.kode), pc.grup]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                    </svg>
                    <span>Buka Sesi</span>
                </button>` : ''}

                ${isAdminMode ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-amber-400 hover:bg-amber-950/40 hover:text-amber-300 transition-colors text-left font-mono"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.logoutAdmin", [pcId, pc.sesi_detail ? pc.sesi_detail.id : 'null']]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                    </svg>
                    <span>Logout Sesi Admin</span>
                </button>` : ''}

                ${hasSesi ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["TambahModal.open", [pc.sesi_detail.id, pc.grup]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <span>Tambah Waktu</span>
                </button>` : ''}

                ${hasSesi ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left font-mono"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["DOM.call", [(pc.sesi_detail.tipe === 'guest' ? 'Dashboard.showGuestRefundModal' : 'Dashboard.showMemberRefundModal'), (pc.sesi_detail.tipe === 'guest' ? pc.sesi_detail.id : pc.sesi_detail.member_id)]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z"/>
                    </svg>
                    <span>Refund Paket</span>
                </button>` : ''}

                ${hasSesi ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.tutupSesi", [pc.sesi_detail.id]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                    <span>Tutup Sesi</span>
                </button>` : ''}

                ${hasSesi ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.pindahSesi", [pc.sesi_detail.id, pc.sesi_detail.tipe, pc.grup]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>
                    </svg>
                    <span>Pindah PC</span>
                </button>` : ''}

                <div class="border-t border-[#222] my-1 remote-hide-action"></div>

                ${hasMac ? `
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-green-400 hover:bg-green-950/40 hover:text-green-300 transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.wolSingle", [pcId]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9"/>
                    </svg>
                    <span>Wake-on-LAN</span>
                    <span class="ml-auto text-[9px] lg:text-base text-green-700 font-mono">${pc.mac_address}</span>
                </button>` : `
                <div class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-600 cursor-not-allowed text-left" title="Tambahkan MAC Address di tab PC terlebih dahulu">
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9"/>
                    </svg>
                    <span>Wake-on-LAN</span>
                    <span class="ml-auto text-[9px] lg:text-base text-neutral-700">No MAC</span>
                </div>`}

                ${pc.status !== 'offline' ? `
                <div class="border-t border-[#222] my-1 remote-hide-action"></div>
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-amber-400 hover:bg-amber-950/40 hover:text-amber-300 transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.remoteAction", [pcId, "update", pc.kode]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v10m0 0l-3-3m3 3l3-3" />
                    </svg>
                    <span>Update Klien</span>
                </button>
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.remoteAction", [pcId, "restart", pc.kode]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.5" />
                    </svg>
                    <span>Restart PC</span>
                </button>
                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-red-500 hover:bg-red-950/50 hover:text-red-400 transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.remoteAction", [pcId, "shutdown", pc.kode]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L12 12m0-6v6" />
                    </svg>
                    <span>Shutdown PC</span>
                </button>` : ''}
            `;
    };
})();
