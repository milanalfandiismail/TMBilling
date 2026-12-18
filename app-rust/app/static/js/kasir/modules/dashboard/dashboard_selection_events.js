(function () {
    'use strict';
    window.__TM_DashboardSelectionEvents = {
    handleCardMouseDown(event, pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!this.isDesktopBreakpoint()) return;
        if (event.button !== 0) return; // Only left click

        // If Alt is held on draggable card, leave it to HTML5 drag Pindah PC
        if (event.altKey) return;
        // If Ctrl or Shift is held, leave it to click handler
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;

        event.preventDefault();
        const card = document.querySelector(`.pc-card-item[data-pc-id="${pcId}"]`);
        const grup = card ? (card.dataset.pcGrup || '') : '';

        this.isMouseDown = true;
        this.dragStartPcId = pcId;
        this.dragStartGrup = grup;
        this.currentHoverPcId = pcId;
        this.hasDragged = false;

        // If card is not already selected in a multi-selection, start new brush trail with this card
        if (!this.selectedPcIds.has(pcId) || this.selectedPcIds.size <= 1) {
            this.selectedPcIds.clear();
            this.selectedPcIds.add(pcId);
            this.lastSelectedId = pcId;
            this.updateUI();
        }
    },

    handleCardClick(event, pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!this.isDesktopBreakpoint()) {
            Dashboard.showContextMenu(event, pcId);
            return;
        }

        // If user just finished dragging across cards, ignore click event
        if (this._justFinishedDrag) {
            this._justFinishedDrag = false;
            return;
        }

        const isCtrl = event.ctrlKey || event.metaKey;
        const isShift = event.shiftKey;

        if (isShift && this.lastSelectedId !== null) {
            this.selectRange(this.lastSelectedId, pcId);
            return;
        }

        if (isCtrl) {
            this.toggleSelect(pcId);
            return;
        }

        // If multiple cards are already selected:
        if (this.selectedPcIds.size > 1) {
            if (this.selectedPcIds.has(pcId)) {
                // Clicked on one of the selected cards: open batch context menu
                this.showBatchContextMenu(event);
            } else {
                // Clicked on an unselected card: clear selection and open single context menu
                this.clearSelection();
                Dashboard.showContextMenu(event, pcId);
            }
            return;
        }

        // Single normal click: Open standard context menu
        Dashboard.showContextMenu(event, pcId);
    },

    handleCardContextMenu(event, pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        if (!this.isDesktopBreakpoint()) {
            Dashboard.showContextMenu(event, pcId);
            return;
        }

        const isCtrl = event.ctrlKey || event.metaKey;
        if (isCtrl) {
            this.toggleSelect(pcId);
            return;
        }

        // If multiple cards are selected and right-clicking on one of them:
        if (this.selectedPcIds.size > 1 && this.selectedPcIds.has(pcId)) {
            this.showBatchContextMenu(event);
            return;
        }

        // If right clicking on unselected card while others were selected: clear and open single menu
        if (this.selectedPcIds.size > 0 && !this.selectedPcIds.has(pcId)) {
            this.clearSelection();
        }

        Dashboard.showContextMenu(event, pcId);
    },
    };
})();
