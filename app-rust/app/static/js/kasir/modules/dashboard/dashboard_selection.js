// app/static/js/kasir/modules/dashboard/dashboard_selection.js
// Facade: state selection + modul core/events/actions/context-menu/batch.

(function () {
    'use strict';

    const DashboardSelection = {
        selectedPcIds: new Set(),
        lastSelectedId: null,

        isMouseDown: false,
        dragStartPcId: null,
        dragStartGrup: null,
        currentHoverPcId: null,
        hasDragged: false,
        _justFinishedDrag: false,
        _initialized: false,
    };

    [
        window.__TM_DashboardSelectionCore,
        window.__TM_DashboardSelectionEvents,
        window.__TM_DashboardSelectionActions,
        window.__TM_DashboardSelectionContextMenu,
        window.__TM_DashboardSelectionBatch,
    ].forEach((mod) => Object.assign(DashboardSelection, mod));

    window.DashboardSelection = DashboardSelection;
})();
