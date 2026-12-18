// static/js/kasir/modules/maintenance/pc_select.js
(function () {
    window.__TM_Maintenance = window.__TM_Maintenance || {};
    window.__TM_Maintenance.pcSelect = {
        async openSelectPCModal(context) {
            this.pcSelectContext = context;
            const modal = document.getElementById('modal-select-pc');
            if (modal) {
                modal.classList.remove('hidden');
            }

            const allBtn = document.getElementById('btn-pc-select-all');
            if (context === 'input') {
                if (allBtn) allBtn.classList.add('hidden');
            } else {
                if (allBtn) allBtn.classList.remove('hidden');
            }

            const searchInput = document.getElementById('pc-select-search');
            if (searchInput) {
                searchInput.value = '';
            }

            const container = document.getElementById('pc-select-grid-container');
            if (!this.pcs || this.pcs.length === 0) {
                if (container) {
                    container.innerHTML = '<div class="text-center py-8 text-neutral-500 text-xs">Memuat daftar unit PC...</div>';
                }
                await this.loadPCs();
            } else {
                this.renderPCSelectGrid();
            }

            this.filterPCSelectGrid();

            if (searchInput) {
                setTimeout(() => searchInput.focus(), 50);
            }
        },

        closeSelectPCModal() {
            document.getElementById('modal-select-pc')?.classList.add('hidden');
        },

        renderPCSelectGrid() {
            const container = document.getElementById('pc-select-grid-container');
            if (!container) return;

            if (!this.pcs || this.pcs.length === 0) {
                container.innerHTML = '<div class="text-center py-8 text-neutral-500 text-xs">Tidak ada unit PC terdaftar.</div>';
                return;
            }

            const grouped = {};
            const groupColors = {};
            const groupIds = {};
            this.pcs.forEach(pc => {
                const g = pc.grup || 'Reguler';
                if (!grouped[g]) {
                    grouped[g] = [];
                    groupIds[g] = Number(pc.grup_id || 0);
                }
                grouped[g].push(pc);
                if (pc.grup_warna) {
                    groupColors[g] = pc.grup_warna;
                }
            });

            let html = '';
            Object.keys(grouped).sort((a, b) => (groupIds[a] || 0) - (groupIds[b] || 0)).forEach(gName => {
                const gColor = groupColors[gName] || '#888888';
                html += `
                    <div class="pc-group-section" data-group="${Utils.escapeHtml(gName)}">
                        <div class="text-[10px] lg:max-xl:text-[10px] xl:text-xs uppercase font-bold tracking-wider mb-2 pb-1 border-b" style="color: ${Utils.escapeHtml(gColor)}; border-color: ${Utils.escapeHtml(gColor)}33;">${Utils.escapeHtml(gName)}</div>
                        <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            ${grouped[gName].map(pc => `
                                <button type="button" 
                                    class="pc-item-btn p-2 sm:p-2.5 bg-[#050505] border border-[#1c1c1c] rounded text-center hover:bg-neutral-100 hover:text-black hover:border-white transition-all text-xs font-bold flex flex-col items-center justify-center gap-1 group"
                                    data-id="${pc.id}" 
                                    data-kode="${Utils.escapeHtml(pc.kode)}"
                                    data-nama="${Utils.escapeHtml(pc.nama || '')}"
                                     data-on-click="Maintenance.selectPCFromModal" data-on-click-args='${JSON.stringify([pc.id, pc.kode]).split("'").join("&#39;")}'>
                                    <span class="font-mono text-neutral-200 group-hover:text-black font-bold text-xs lg:max-xl:text-xs xl:text-sm">${Utils.escapeHtml(pc.kode)}</span>
                                    <span class="text-[9px] lg:max-xl:text-[9px] xl:text-[11px] text-neutral-500 group-hover:text-neutral-700 font-normal truncate max-w-full">${Utils.escapeHtml(pc.nama || '')}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        },

        filterPCSelectGrid() {
            const query = document.getElementById('pc-select-search')?.value.toLowerCase().trim() || '';
            const sections = document.querySelectorAll('.pc-group-section');
            let totalVisible = 0;

            sections.forEach(section => {
                let visibleCount = 0;
                const buttons = section.querySelectorAll('.pc-item-btn');
                buttons.forEach(btn => {
                    const kode = (btn.getAttribute('data-kode') || '').toLowerCase();
                    const nama = (btn.getAttribute('data-nama') || '').toLowerCase();
                    if (!query || kode.includes(query) || nama.includes(query)) {
                        btn.classList.remove('hidden');
                        visibleCount++;
                    } else {
                        btn.classList.add('hidden');
                    }
                });

                if (visibleCount > 0) {
                    section.classList.remove('hidden');
                    totalVisible += visibleCount;
                } else {
                    section.classList.add('hidden');
                }
            });

            let emptyMsg = document.getElementById('pc-select-empty-msg');
            if (totalVisible === 0 && sections.length > 0) {
                if (!emptyMsg) {
                    const container = document.getElementById('pc-select-grid-container');
                    emptyMsg = document.createElement('div');
                    emptyMsg.id = 'pc-select-empty-msg';
                    emptyMsg.className = 'text-center py-8 text-neutral-500 text-xs';
                    emptyMsg.innerText = 'Tidak ada unit PC yang cocok dengan kata kunci.';
                    container?.appendChild(emptyMsg);
                }
                emptyMsg.classList.remove('hidden');
            } else if (emptyMsg) {
                emptyMsg.classList.add('hidden');
            }
        },

        selectPCFromModal(pcId, pcKode) {
            if (this.pcSelectContext === 'filter') {
                const valInput = document.getElementById('maint-filter-pc-val');
                const labelSpan = document.getElementById('label-maint-filter-pc');
                if (valInput) valInput.value = pcId || '';
                if (labelSpan) labelSpan.innerText = pcKode || 'Semua PC';
                this.load();
            } else if (this.pcSelectContext === 'report') {
                const valInput = document.getElementById('maint-report-pc-val');
                const labelSpan = document.getElementById('label-maint-report-pc');
                if (valInput) valInput.value = pcId || '';
                if (labelSpan) labelSpan.innerText = pcKode || 'Semua PC';
                if (typeof LaporanMaintenance !== 'undefined') {
                    LaporanMaintenance.loadReport();
                }
            } else if (this.pcSelectContext === 'input') {
                const valInput = document.getElementById('maint-input-pc-val');
                const labelSpan = document.getElementById('label-maint-input-pc');
                if (valInput) valInput.value = pcId || '';
                if (labelSpan) labelSpan.innerText = pcKode || '-- Pilih Unit PC --';
            }

            this.closeSelectPCModal();
        },
    };
})();
