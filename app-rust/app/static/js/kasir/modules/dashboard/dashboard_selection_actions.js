(function () {
    'use strict';
    window.__TM_DashboardSelectionActions = {
    // Get list of PC IDs in order as currently displayed in the DOM (optionally per group)
    getDisplayedPcIds(grupKey = null) {
        const selector = grupKey ? `.pc-card-item[data-pc-grup="${grupKey}"]` : '.pc-card-item';
        const cards = document.querySelectorAll(selector);
        const ids = [];
        cards.forEach(c => {
            const id = parseInt(c.dataset.pcId);
            if (id) ids.push(id);
        });
        return ids;
    },
    toggleSelect(pcId) {
        if (this.selectedPcIds.has(pcId)) {
            this.selectedPcIds.delete(pcId);
        } else {
            this.selectedPcIds.add(pcId);
            this.lastSelectedId = pcId;
        }
        this.updateUI();
    },

    selectRange(fromPcId, toPcId) {
        const fromCard = document.querySelector(`.pc-card-item[data-pc-id="${fromPcId}"]`);
        const toCard = document.querySelector(`.pc-card-item[data-pc-id="${toPcId}"]`);

        if (!fromCard || !toCard) return;

        const fromGrup = fromCard.dataset.pcGrup || '';
        const toGrup = toCard.dataset.pcGrup || '';

        // Multi-select/range drag strictly isolated within the same group
        if (fromGrup !== toGrup) return;

        const fromGrid = fromCard.closest('.auto-grid-container, .manual-grid-container');
        const toGrid = toCard.closest('.auto-grid-container, .manual-grid-container');

        // Ensure both cards are within the same grid container
        if (fromGrid !== toGrid) return;

        const isAutoSort = fromGrid && fromGrid.classList.contains('auto-grid-container');
        const fromPosX = parseInt(fromCard.dataset.posX);
        const fromPosY = parseInt(fromCard.dataset.posY);
        const toPosX = parseInt(toCard.dataset.posX);
        const toPosY = parseInt(toCard.dataset.posY);

        const isBothMapped = !isAutoSort && (fromPosX >= 0 && fromPosY >= 0 && toPosX >= 0 && toPosY >= 0);

        this.selectedPcIds.clear();

        if (isBothMapped && fromGrid) {
            // 2D Spatial Range Selection (Denah Manual Layout Bounding Box)
            const minX = Math.min(fromPosX, toPosX);
            const maxX = Math.max(fromPosX, toPosX);
            const minY = Math.min(fromPosY, toPosY);
            const maxY = Math.max(fromPosY, toPosY);

            const cards = fromGrid.querySelectorAll('.pc-card-item');
            cards.forEach(c => {
                const px = parseInt(c.dataset.posX);
                const py = parseInt(c.dataset.posY);
                const id = parseInt(c.dataset.pcId);
                if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
                    if (id) this.selectedPcIds.add(id);
                }
            });
        } else {
            // Linear / Auto-Sort / Unmapped Selection within container
            const container = fromGrid || fromCard.parentElement;
            if (!container) return;

            const cards = Array.from(container.querySelectorAll('.pc-card-item'));
            const fromIdx = cards.indexOf(fromCard);
            const toIdx = cards.indexOf(toCard);

            if (fromIdx !== -1 && toIdx !== -1) {
                const start = Math.min(fromIdx, toIdx);
                const end = Math.max(fromIdx, toIdx);
                for (let i = start; i <= end; i++) {
                    const id = parseInt(cards[i].dataset.pcId);
                    if (id) this.selectedPcIds.add(id);
                }
            }
        }

        this.lastSelectedId = toPcId;
        this.updateUI();
    },

    clearSelection() {
        this.selectedPcIds.clear();
        this.lastSelectedId = null;
        this.isMouseDown = false;
        this.hasDragged = false;
        this.dragStartPcId = null;
        this.dragStartGrup = null;
        this.currentHoverPcId = null;
        this.updateUI();
    },

    isSelected(pcId) {
        return this.selectedPcIds.has(pcId);
    },

    getSelectedPcs() {
        this._pruneStaleSelection();
        const allPcs = Dashboard.lastData?.pc_list || [];
        return allPcs.filter(p => this.selectedPcIds.has(p.id));
    },
    };
})();
