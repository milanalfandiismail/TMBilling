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
        if (el.hasAttribute('data-on-' + ev.type + '-self') && ev.target !== el) return;
        if (el.hasAttribute('data-on-' + ev.type + '-prevent')) ev.preventDefault();
        const argumen = bacaArgs(el, ev.type);
        if (el.hasAttribute('data-on-' + ev.type + '-el')) argumen.push(el);
        fn.apply(el, argumen.concat([ev]));
    }

    EVENTS.forEach((jenis) => document.addEventListener(jenis, jalankan, true));


    // Semantik tambahan agar konversi inline tetap setara.
    // data-on-click-self : hanya bila event.target === elemen (klik backdrop).
    // data-on-click-prevent : panggil event.preventDefault().
    // data-on-click-el : kirim elemen sebagai argumen terakhir (pengganti "this").
    // DOM.reset(id, "Modul.fn", [args]) : kosongkan input lalu panggil fungsi.
    window.DOM = Object.assign(window.DOM || {}, {
        reset(id, nama, args) {
            const el = document.getElementById(id);
            if (el) el.value = '';
            const fn = nama ? ambil(nama) : null;
            if (typeof fn === 'function') fn(...(Array.isArray(args) ? args : []));
        },
        reset2(idA, idB, nama) {
            const a = document.getElementById(idA);
            const b = document.getElementById(idB);
            if (a) a.value = '';
            if (b) b.value = '';
            const fn = ambil(nama);
            if (typeof fn === 'function') fn();
        },
        toggle(id, kelas) {
            const el = document.getElementById(id);
            if (el) el.classList.toggle(kelas);
        },
    });
    // Helper kecil untuk handler yang sebelumnya memanggil API DOM langsung.
    window.DOM = Object.assign(window.DOM || {}, {
        click(id) {
            const el = document.getElementById(id);
            if (el) el.click();
        },
    });
})();
