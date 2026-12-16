// app/static/js/kasir/modules/catatan/index.js
// Modul Catatan Fleksibel (.txt) untuk Kasir dan Admin TMBilling

const Catatan = window.__TM_Catatan;

window.Catatan = Catatan;

document.addEventListener('DOMContentLoaded', () => {
    // Siapkan modul Catatan
    Catatan.init();
});
