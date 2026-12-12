// Delegasi event: pengganti handler inline (onclick="...") agar CSP tanpa unsafe-inline.
// Atribut: data-on-click="Modul.fungsi" data-on-click-args='["teks", 1]'
// Urutan argumen: isi JSON lalu objek event. this = elemen pemicu.
(function () {
    'use strict';

    const EVENTS = ['click', 'change', 'input', 'submit', 'keydown', 'keyup', 'blur', 'focus'];

    function ambil(nama) {
        return String(nama || '')
            .split('.')
            .filter(Boolean)
            .reduce((obj, kunci) => (obj == null ? undefined : obj[kunci]), window);
    }

    function bacaArgs(el, jenis) {
        const teks =
            el.getAttribute('data-on-' + jenis + '-args') ||
            el.getAttribute('data-on-args');
        if (!teks) return [];
        try {
            const nilai = JSON.parse(teks);
            return Array.isArray(nilai) ? nilai : [nilai];
        } catch (e) {
            console.error('[delegation] args bukan JSON valid', el, e);
            return [];
        }
    }

    function jalankan(ev) {
        const el = ev.target && ev.target.closest
            ? ev.target.closest('[data-on-' + ev.type + ']')
            : null;
        if (!el) return;
        const nama = el.getAttribute('data-on-' + ev.type);
        const fn = ambil(nama);
        if (typeof fn !== 'function') {
            console.warn('[delegation] fungsi tidak ditemukan:', nama, el);
            return;
        }
        fn.apply(el, bacaArgs(el, ev.type).concat([ev]));
    }

    EVENTS.forEach((jenis) => document.addEventListener(jenis, jalankan, true));

    // Helper kecil untuk handler yang sebelumnya memanggil API DOM langsung.
    window.DOM = Object.assign(window.DOM || {}, {
        click(id) {
            const el = document.getElementById(id);
            if (el) el.click();
        },
    });
})();
