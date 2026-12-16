// app/static/js/kasir/components/modal-tambah.js

(function () {
    const parts = window.__TM_TambahModalParts || {};
    const TambahModal = Object.assign({}, parts.state, parts.render, parts.controls, parts.submit);
    window.TambahModal = TambahModal;
})();
