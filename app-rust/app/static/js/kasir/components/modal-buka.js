// app/static/js/kasir/components/modal-buka.js

(function () {
    const parts = window.__TM_BukaModalParts || {};
    const BukaModal = Object.assign({}, parts.state, parts.render, parts.paket, parts.preview, parts.submit);
    window.BukaModal = BukaModal;
})();
