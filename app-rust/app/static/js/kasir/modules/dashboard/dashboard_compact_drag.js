// app/static/js/kasir/modules/dashboard/dashboard_compact_drag.js
;(function () {
    const parts = (window.__TMCompactGridParts = window.__TMCompactGridParts || {});
    Object.assign(parts, {
    _onCardDragStart(event, sesiId, pcKode, grup, cardEl) {
        if (window.DashboardSelection) DashboardSelection.isMouseDown = false;
        Dashboard._dragSource = { sesiId, pcKode, grup };
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', pcKode);
            if (cardEl && event.dataTransfer.setDragImage) {
                event.dataTransfer.setDragImage(cardEl, 24, 24);
            }
        }
    },

    _onCardDragOver(event, cardEl) {
        const src = Dashboard._dragSource;
        if (!src || !cardEl) return;
        const targetGrup = cardEl.dataset.pcGrup || '';
        if (targetGrup === src.grup) {
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
            cardEl.classList.add('ring-2', 'ring-emerald-400');
        }
    },

    _onCardDragLeave(cardEl) {
        if (cardEl) cardEl.classList.remove('ring-2', 'ring-emerald-400');
    },

    _onCardDrop(event, cardEl) {
        if (cardEl) cardEl.classList.remove('ring-2', 'ring-emerald-400');
        const src = Dashboard._dragSource;
        Dashboard._dragSource = null;
        if (!src || !cardEl) return;
        const targetGrup = cardEl.dataset.pcGrup || '';
        const targetKode = cardEl.dataset.pcKode || '';
        if (targetGrup !== src.grup) {
            Toast.error('Pindah PC hanya bisa dalam satu grup zona yang sama');
            return;
        }
        event.preventDefault();
        Dashboard.confirmDragPindah(src.sesiId, src.pcKode, targetKode);
    },

    _onCardDragEnd() {
        Dashboard._dragSource = null;
        document.querySelectorAll('.pc-card-item').forEach(el => {
            el.classList.remove('ring-2', 'ring-emerald-400', 'cursor-grab', 'active:cursor-grabbing');
            if (el.dataset.canDrag === '1') el.draggable = false;
        });
    },
    });
})();
