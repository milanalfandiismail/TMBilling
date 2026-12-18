(function () {
    'use strict';
    window.__TM_DashboardSelectionContextMenu = {
    showBatchContextMenu(event) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        Dashboard.closeContextMenu();
        const selectedPcs = this.getSelectedPcs();
        if (selectedPcs.length === 0) return;

        const count = selectedPcs.length;
        const kosongPcs = selectedPcs.filter(p => p.status === 'kosong');
        const aktifPcs = selectedPcs.filter(p => p.status === 'terpakai' && p.sesi_detail && p.sesi_detail.tipe !== 'admin');
        const macPcs = selectedPcs.filter(p => !!p.mac_address);
        const onlinePcs = selectedPcs.filter(p => p.status_koneksi === 'online');

        // Smart Visibility Logic:
        // - Buka Sesi (Guest Batch): Only if ALL selected PCs are empty/idle
        // - Tambah Sesi: Only if ALL selected PCs have active playing sessions
        // - If mixed: neither Buka Sesi nor Tambah Sesi is shown
        const isAllKosong = (kosongPcs.length === count);
        const isAllAktif = (aktifPcs.length === count);

        const pcSummary = Utils.escapeHtml(selectedPcs.length <= 3
            ? selectedPcs.map(p => p.kode).join(', ') 
            : `${selectedPcs.slice(0, 3).map(p => p.kode).join(', ')} +${selectedPcs.length - 3}`);

        const menu = document.createElement('div');
        menu.id = 'pc-context-menu';
        menu.className = 'fixed z-[9999] w-56 lg:w-60 xl:w-64 max-w-[280px] py-1.5 bg-[#141414] border border-[#2a2a2a] rounded-xl shadow-2xl overflow-hidden select-none';

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        menu.innerHTML = `
            <div class="px-3.5 py-2 border-b border-[#222] mb-1 min-w-0">
                <div class="text-xs lg:text-sm font-bold text-indigo-300 font-mono flex items-center gap-1.5 truncate">
                    <span class="w-2 h-2 rounded-full bg-indigo-400 shrink-0"></span>
                    <span class="truncate">${count} Unit PC Terpilih</span>
                </div>
                <div class="text-[10px] lg:text-xs text-neutral-400 font-mono truncate mt-0.5" title="${Utils.escapeHtml(selectedPcs.map(p => p.kode).join(', '))}">
                    ${pcSummary}
                </div>
            </div>

            <!-- Buka Sesi (Guest Batch) - Only if ALL PCs are empty -->
            ${isAllKosong ? `
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-emerald-300 hover:bg-[#1f1f1f] hover:text-emerald-200 transition-colors text-left min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='[["Dashboard.closeContextMenu", []], ["DashboardSelection.openBatchBukaModal", []]]'>
                <svg class="w-3.5 h-3.5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
                <span class="truncate">Buka Sesi (${count} PC)</span>
            </button>` : ''}

            <!-- Tambah Sesi - Only if ALL PCs have active sessions -->
            ${isAllAktif ? `
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-neutral-300 hover:bg-[#1f1f1f] hover:text-white transition-colors text-left min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='[["Dashboard.closeContextMenu", []], ["DashboardSelection.openBatchTambahModal", []]]'>
                <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <span class="truncate">Tambah Waktu (${count} Sesi)</span>
            </button>` : ''}

            <!-- Tutup Sesi - If any active sessions exist -->
            ${aktifPcs.length > 0 ? `
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='[["Dashboard.closeContextMenu", []], ["DashboardSelection.tutupSesiBatchConfirm", []]]'>
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                <span class="truncate">Tutup Sesi (${aktifPcs.length} Sesi)</span>
            </button>` : ''}

            <!-- Wake-on-LAN -->
            ${macPcs.length > 0 ? `
            <div class="border-t border-[#222] my-1 remote-hide-action"></div>
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-green-400 hover:bg-green-950/40 hover:text-green-300 transition-colors text-left font-mono min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='[["Dashboard.closeContextMenu", []], ["DashboardSelection.wolBatchAction", []]]'>
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9"/></svg>
                <span class="truncate">Wake-on-LAN (${macPcs.length} PC)</span>
            </button>` : ''}

            <!-- Restart & Shutdown -->
            ${onlinePcs.length > 0 ? `
            <div class="border-t border-[#222] my-1 remote-hide-action"></div>
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["DashboardSelection.remoteBatchConfirm", ["restart"]]]).split("'").join("&#39;")}'>
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.5"/></svg>
                <span class="truncate">Restart (${onlinePcs.length} PC)</span>
            </button>
            <button class="ctx-item remote-hide-action w-full flex items-center gap-2.5 px-3.5 py-2 text-xs lg:text-sm text-red-500 hover:bg-red-950/50 hover:text-red-400 transition-colors text-left min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Dashboard.closeContextMenu", []], ["DashboardSelection.remoteBatchConfirm", ["shutdown"]]]).split("'").join("&#39;")}'>
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L12 12m0-6v6"/></svg>
                <span class="truncate">Shutdown (${onlinePcs.length} PC)</span>
            </button>` : ''}

            <div class="border-t border-[#222] my-1"></div>
            <button class="ctx-item w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-neutral-400 hover:bg-[#1f1f1f] hover:text-neutral-200 transition-colors text-left font-mono min-w-0"
                     data-on-click='DOM.chain' data-on-click-args='[["Dashboard.closeContextMenu", []], ["DashboardSelection.clearSelection", []]]'>
                <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                <span class="truncate">Batalkan Pilihan (Esc)</span>
            </button>
        `;

        document.body.appendChild(menu);
        const mw = menu.offsetWidth || 220;
        const mh = menu.offsetHeight || 240;
        let x = event.clientX || window.innerWidth / 2;
        let y = event.clientY || window.innerHeight / 2;
        if (x + mw > window.innerWidth) x = window.innerWidth - mw - 8;
        if (y + mh > window.innerHeight) y = window.innerHeight - mh - 8;
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        if (typeof Dashboard !== 'undefined' && typeof Dashboard.setupContextMenuListeners === 'function') {
            Dashboard.setupContextMenuListeners();
        }
    },
    };
})();
