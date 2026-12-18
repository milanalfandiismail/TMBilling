// app/static/js/kasir/modules/game/game_tags_crud.js
(function () {
    const ns = window.__TM_GameTagsCrudParts || {};
    Object.assign(GameManagement, ns.tags, ns.submit, ns.lightbox);
})();

const KategoriManagement = (window.__TM_GameTagsCrudParts || {}).kategori || {};
window.KategoriManagement = KategoriManagement;
