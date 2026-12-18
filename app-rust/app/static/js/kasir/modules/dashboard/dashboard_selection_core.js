(function () {
    'use strict';
    window.__TM_DashboardSelectionCore = {
    _pruneStaleSelection() {
        if (typeof Dashboard === 'undefined' || !Dashboard.lastData || !Array.isArray(Dashboard.lastData.pc_list)) return;
        const validIds = new Set(Dashboard.lastData.pc_list.map(p => p.id));
        this.selectedPcIds.forEach(id => {
            if (!validIds.has(id)) this.selectedPcIds.delete(id);
        });
        if (this.lastSelectedId && !validIds.has(this.lastSelectedId)) this.lastSelectedId = null;
    },

    isDesktopBreakpoint() {
        return typeof window !== 'undefined' && window.innerWidth >= 1024;
    },

    init() {
        if (this._initialized) return;
        this._initialized = true;

        this._createFloatingToolbar();
        this._attachGlobalListeners();
    },

    _createFloatingToolbar() {
        if (document.getElementById('batch-action-toolbar')) return;
        const toolbar = document.createElement('div');
        toolbar.id = 'batch-action-toolbar';
        toolbar.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[9995] bg-[#111111] border border-[#2a2a2a] rounded-full px-4 py-2 shadow-[0_10px_35px_rgba(0,0,0,0.8)] flex items-center gap-3 hidden';
        document.body.appendChild(toolbar);
    },

    _attachGlobalListeners() {
        // Clear selection on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.selectedPcIds.size > 0) {
                if (!document.getElementById('pc-context-menu')) {
                    this.clearSelection();
                }
            }
        });

        // Global mousemove to track card-to-card brush / trail drag smoothly across cards
        window.addEventListener('mousemove', (e) => {
            if (!this.isMouseDown || !this.dragStartPcId || !this.isDesktopBreakpoint()) return;

            const el = document.elementFromPoint(e.clientX, e.clientY);
            if (!el) return;

            const card = el.closest('.pc-card-item');
            if (!card || !card.dataset.pcId) return;

            // Group isolation: only select cards in the same group where drag started
            const grup = card.dataset.pcGrup || '';
            if (this.dragStartGrup && grup !== this.dragStartGrup) return;

            const targetPcId = parseInt(card.dataset.pcId);
            if (targetPcId && targetPcId !== this.currentHoverPcId) {
                this.currentHoverPcId = targetPcId;
                if (targetPcId !== this.dragStartPcId) {
                    this.hasDragged = true;
                }
                // Brush Trail Mode: Add every card the mouse actually touches / sweeps over
                this.selectedPcIds.add(targetPcId);
                this.lastSelectedId = targetPcId;
                this.updateUI();
            }
        });

        // Global mouseup to finalize card drag without clearing selection
        window.addEventListener('mouseup', () => {
            if (this.isMouseDown) {
                this.isMouseDown = false;
                if (this.hasDragged) {
                    this._justFinishedDrag = true;
                    setTimeout(() => {
                        this._justFinishedDrag = false;
                    }, 120);
                }
                this.dragStartPcId = null;
                this.dragStartGrup = null;
                this.currentHoverPcId = null;
                this.hasDragged = false;
            }
        });

        // Click outside on background to clear selection if not holding Ctrl
        window.addEventListener('click', (e) => {
            if (!this.isDesktopBreakpoint()) return;
            if (this._justFinishedDrag) return;
            if (this.selectedPcIds.size === 0) return;

            const target = e.target;
            if (!target.closest('.pc-card-item, #batch-action-toolbar, #pc-context-menu') && !e.ctrlKey && !e.metaKey) {
                this.clearSelection();
            }
        });
    },
    _applyCardSelectionVisual(card, isSelected) {
        const badge = card.querySelector('.selection-check-badge');
        if (isSelected) {
            card.classList.add('ring-2', 'ring-indigo-500', 'border-indigo-400', 'bg-indigo-950/30');
            if (badge) badge.classList.remove('hidden');
        } else {
            card.classList.remove('ring-2', 'ring-indigo-500', 'border-indigo-400', 'bg-indigo-950/30');
            if (badge) badge.classList.add('hidden');
        }
    },

    updateUI() {
        this._pruneStaleSelection();
        // 1. Update Card Visuals in DOM
        const cards = document.querySelectorAll('.pc-card-item');
        cards.forEach(card => {
            const pcId = parseInt(card.dataset.pcId);
            const isSel = this.selectedPcIds.has(pcId);
            this._applyCardSelectionVisual(card, isSel);
        });

        // 2. Update Floating Info Pill
        this._renderFloatingToolbar();
    },

    _renderFloatingToolbar() {
        const toolbar = document.getElementById('batch-action-toolbar');
        if (!toolbar) return;

        const count = this.selectedPcIds.size;
        if (count < 2 || !this.isDesktopBreakpoint()) {
            toolbar.classList.add('hidden');
            return;
        }

        const selectedPcs = this.getSelectedPcs();
        const pcKodeSummary = Utils.escapeHtml(selectedPcs.slice(0, 5).map(p => p.kode).join(', ') + (selectedPcs.length > 5 ? ` +${selectedPcs.length - 5}` : ''));

        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        toolbar.innerHTML = `
            <div class="flex items-center gap-2.5">
                <span class="w-2 h-2 rounded-full bg-indigo-400"></span>
                <span class="text-xs font-mono font-medium text-neutral-300">
                    <strong class="text-indigo-300 font-bold">${count} PC Terpilih:</strong> ${pcKodeSummary}
                </span>
            </div>
            <button  data-on-click="DashboardSelection.clearSelection" 
                class="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-full transition-colors ml-1" 
                title="Batalkan Pilihan (Esc)">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
        `;
        toolbar.classList.remove('hidden');
    },
    };
})();
