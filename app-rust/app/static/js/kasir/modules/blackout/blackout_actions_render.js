// app/static/js/kasir/modules/blackout/blackout_actions_render.js
(function () {
    window.__TM_BlackoutActionsParts = window.__TM_BlackoutActionsParts || {};
    Object.assign(window.__TM_BlackoutActionsParts, {
    // Argumen string aman untuk inline onclick: JSON string + escape HTML atribut.
    _jsArg(v) {
        return Utils.escapeHtml(JSON.stringify(v == null ? '' : String(v)));
    },

    renderEmpty() {
        const tbody = document.getElementById('blackout-table-body');
        const pagination = document.getElementById('blackout-pagination-controls');
        if (pagination) pagination.innerHTML = '';
        if (!tbody) return;

        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="py-10 text-center">
                    <div class="flex flex-col items-center justify-center text-neutral-500">
                        <svg class="w-8 h-8 mb-2 opacity-30 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        <p class="text-xs font-bold uppercase tracking-wider text-neutral-300">Sistem Stabil</p>
                        <p class="text-[11px] text-neutral-500 mt-0.5">Tidak ada catatan sesi gangguan blackout pada tanggal ini.</p>
                    </div>
                </td>
            </tr>`;
    },

    renderTable(items) {
        const tbody = document.getElementById('blackout-table-body');
        if (!tbody) return;

        if (this.allData.length === 0) {
            this.renderEmpty();
            return;
        }

        if (items.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-8 text-center">
                        <div class="flex flex-col items-center justify-center text-neutral-500">
                            <svg class="w-7 h-7 mb-1.5 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                            <p class="text-xs font-bold uppercase tracking-wider text-neutral-400">Sesi Tidak Ditemukan</p>
                            <p class="text-[10px] text-neutral-500 mt-0.5">Tidak ada sesi yang cocok dengan kriteria filter saat ini.</p>
                            <button  data-on-click="Blackout.resetFilters" class="mt-2 px-2.5 py-1 bg-neutral-100 hover:bg-white text-black text-xs font-bold rounded transition-colors shadow-sm">Reset Filter</button>
                        </div>
                    </td>
                </tr>`;
            return;
        }

        tbody.innerHTML = items.map(s => this.renderRow(s)).join('');
    },
    });
})();
