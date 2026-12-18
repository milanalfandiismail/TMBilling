(function(){
    window.__TM_DashboardContextMenu = window.__TM_DashboardContextMenu || {};

    window.__TM_DashboardContextMenu.renderSystem = function(menu, pcId, pc) {
            menu.innerHTML = `
                <div class="px-4 py-2 border-b border-[#222] mb-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs lg:text-base font-bold text-indigo-300 font-mono">${Utils.escapeHtml(pc.kode)}</span>
                        <span class="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300 font-bold tracking-wider">SYSTEM</span>
                    </div>
                    <div class="text-[10px] lg:text-xs text-neutral-500 font-mono mt-0.5">${Utils.escapeHtml(pc.ip_address || 'Tidak ada IP')}</div>
                </div>

                <button class="ctx-item w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.showDetail", [pcId]]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <span>Detail PC</span>
                </button>

                <div class="border-t border-[#222] my-1 remote-hide-action"></div>

                <button class="ctx-item remote-hide-action w-full flex items-center gap-3 px-4 py-2 text-xs lg:text-base text-indigo-400 hover:bg-indigo-950/40 hover:text-indigo-300 transition-colors text-left font-mono"
                         data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["Dashboard.clearSesiSystem", [pcId, pc.sesi_detail ? pc.sesi_detail.id : 'null']]]).split("'").join("&#39;")}'>
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                    </svg>
                    <span class="font-bold">Clear Sesi System</span>
                </button>
            `;
    };
})();
