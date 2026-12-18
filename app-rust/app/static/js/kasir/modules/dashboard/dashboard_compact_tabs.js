// app/static/js/kasir/modules/dashboard/dashboard_compact_tabs.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    Object.assign(parts, {
    renderTabs(data) {
        const container = document.getElementById('dashboard-tabs');
        if (!container) return;

        const meta = data.grup_meta || {};
        const groups = Object.keys(data.by_grup || {}).sort((a, b) => {
            const idA = Number(meta[a]?.id || 0);
            const idB = Number(meta[b]?.id || 0);
            return idA !== idB ? idA - idB : a.localeCompare(b);
        });

        let html = `
            <button  data-on-click="Dashboard.setGrup" data-on-click-args='${JSON.stringify(["semua"]).split("'").join("&#39;")}' 
                class="px-3.5 py-1.5 rounded text-xs font-bold transition-all border
                ${Dashboard.activeGrup === 'semua'
                ? 'bg-neutral-100 text-black border-neutral-100 font-extrabold'
                : 'bg-[#0c0c0c] border-[#1c1c1c] text-neutral-400 hover:text-neutral-100 hover:bg-[#121212]'}">
                SEMUA ZONA
            </button>
        `;

        groups.forEach(g => {
            const isActive = Dashboard.activeGrup === g;
            const customColor = meta[g]?.warna || '#737373';
            const safeG = Utils.escapeHtml(g);
            const safeColor = Utils.escapeHtml(customColor);

            html += `
                <button data-grup="${safeG}"  data-on-click="Dashboard.setGrup" data-on-click-el
                    class="px-3.5 py-1.5 rounded text-xs font-bold transition-all border flex items-center gap-1.5
                    ${isActive
                    ? 'bg-neutral-100 text-black border-neutral-100 font-extrabold'
                    : 'bg-[#0c0c0c] border-[#1c1c1c] text-neutral-400 hover:text-neutral-100 hover:bg-[#121212]'}">
                    <span class="w-1.5 h-1.5 rounded-full" style="background-color: ${safeColor}"></span>
                    ${safeG.toUpperCase()}
                </button>
            `;
        });

        container.innerHTML = html;
        this.renderTips();
    },

    renderTips() {
        const el = document.getElementById('dashboard-status-filters');
        if (!el) return;
        const keyCls = 'text-amber-300 font-semibold';
        el.innerHTML = `
            <div class="hidden lg:inline-flex lg:self-start 2xl:self-auto lg:flex-wrap 2xl:flex-nowrap lg:items-center lg:gap-x-2 lg:gap-y-1 lg:px-2.5 lg:py-1 lg:text-[11px] xl:gap-x-2.5 xl:px-3 xl:py-1 xl:text-xs 2xl:gap-x-2.5 2xl:px-3 2xl:py-1.5 2xl:text-xs rounded border-l-2 border-amber-400 bg-amber-500/10 select-none pointer-events-none text-neutral-300">
                <span class="text-amber-400 font-bold uppercase tracking-wider lg:text-[10px] xl:text-[11px] 2xl:text-[11px]">Tips:</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Klik Kiri / Kanan PC</span> = Menu</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Tahan Klik Kiri + Tarik</span> = Pilih Banyak PC</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Ctrl + Klik Kiri</span> = Pilih Satu-Satu</span>
                <span class="text-neutral-600">|</span>
                <span class="whitespace-nowrap"><span class="${keyCls}">Alt + Tahan Klik Kiri &amp; Tarik PC</span> = Pindah PC</span>
            </div>`;
    },
    });
})();
