// app/static/js/kasir/modules/dashboard/dashboard_compact.js
const CompactGrid = Object.assign({
    _groupPages: {},
    _groupOffsets: {},
}, window.__TMCompactGridParts || {});

window.CompactGrid = CompactGrid;
Object.assign(CompactGrid, {
  _cardDown(ev, id) { if (ev.button !== 0) return; if (window.DashboardSelection) DashboardSelection.handleCardMouseDown(ev, id); },
  _cardClick(ev, id) { if (window.DashboardSelection) { DashboardSelection.handleCardClick(ev, id); } else { Dashboard.showContextMenu(ev, id); } },
  _cardContext(ev, id) { if (window.DashboardSelection) DashboardSelection.handleCardContextMenu(ev, id); else Dashboard.showContextMenu(ev, id); }
});

// Scale grid on window resize
window.addEventListener('resize', () => {
    if (window.CompactGrid && typeof window.CompactGrid.adjustGridScale === 'function') {
        window.CompactGrid.adjustGridScale();
    }
});

;(function() {
    if (window._boundAltDragToggle) return;
    window._boundAltDragToggle = true;
    const setAltDrag = (on) => {
        document.querySelectorAll('.pc-card-item[data-can-drag="1"]').forEach(el => {
            el.draggable = on;
            el.classList.toggle('cursor-grab', on);
            el.classList.toggle('active:cursor-grabbing', on);
        });
    };
    window.addEventListener('keydown', (e) => { if (e.key === 'Alt') setAltDrag(true); });
    window.addEventListener('keyup', (e) => { if (e.key === 'Alt') setAltDrag(false); });
    window.addEventListener('blur', () => setAltDrag(false));
})();
