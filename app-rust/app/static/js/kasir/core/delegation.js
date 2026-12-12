// Delegasi event: pengganti handler inline (onclick="...") agar CSP tanpa unsafe-inline.
// Atribut: data-on-click="Modul.fungsi" data-on-click-args='["teks", 1]'
// Urutan argumen: isi JSON lalu objek event. this = elemen pemicu.
(function () {
    'use strict';

    const EVENTS = ['click', 'change', 'input', 'submit', 'keydown', 'keyup', 'blur', 'focus', 'contextmenu', 'mousedown'];

    function ambil(nama) {
        return String(nama || '')
            .split('.')
            .filter(Boolean)
            .reduce((obj, kunci) => (obj == null ? undefined : obj[kunci]), window);
    }

    function bacaArgs(el, jenis, ev) {
        const teks =
            el.getAttribute('data-on-' + jenis + '-args') ||
            el.getAttribute('data-on-args');
        if (!teks) return [];
        try {
            const nilai = JSON.parse(teks);
            return Array.isArray(nilai) ? nilai : [nilai];
        } catch (e) {
            try { const hasil = new Function('event', 'return (' + teks + ');').call(el, ev); return Array.isArray(hasil) ? hasil : [hasil]; } catch (e2) { console.error('[delegation] args bukan JSON valid', el, e); return []; }
        }
    }

    function jalankan(ev) {
        const el = ev.target && ev.target.closest
            ? ev.target.closest('[data-on-' + ev.type + ']')
            : null;
        if (!el) return;
        const nama = el.getAttribute('data-on-' + ev.type);
        const fn = ambil(nama);
        const pemilik = nama && nama.indexOf('.') >= 0 ? ambil(nama.slice(0, nama.lastIndexOf('.'))) : null;
        if (typeof fn !== 'function') {
            console.warn('[delegation] fungsi tidak ditemukan:', nama, el);
            return;
        }
        if (el.hasAttribute('data-on-' + ev.type + '-self') && ev.target !== el) return;
        const kunci = el.getAttribute('data-on-' + ev.type + '-key');
        if (kunci && kunci.split(',').map(function (s) { return s.trim(); }).indexOf(ev.key) < 0) return;
        if (el.hasAttribute('data-on-' + ev.type + '-stop')) ev.stopPropagation();
        if (el.hasAttribute('data-on-' + ev.type + '-prevent')) ev.preventDefault();
        const argumen = bacaArgs(el, ev.type, ev);
        if (el.hasAttribute('data-on-' + ev.type + '-el')) argumen.push(el);
        fn.apply(pemilik || el, argumen.concat([ev]));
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
    window.DOM = Object.assign(window.DOM || {}, {
        chain(daftar) {
            const el = this;
            (Array.isArray(daftar) ? daftar : []).forEach(function (pasangan) {
                const nama = pasangan && pasangan[0];
                const args = (pasangan && pasangan[1]) || [];
                const fn = ambil(nama);
                if (typeof fn === 'function') fn.apply(el, args);
            });
        },
        call(nama) {
            const args = Array.prototype.slice.call(arguments, 1);
            const fn = ambil(nama);
            if (typeof fn === 'function') fn.apply(this, args);
        },
        assign(jalur, nilai) {
            const bagian = String(jalur || '').split('.');
            const kunci = bagian.pop();
            let obj = window;
            bagian.forEach(function (k) { if (obj) obj = obj[k]; });
            if (obj && kunci) obj[kunci] = nilai;
        },
        limitInput(maks) {
            if (this && String(this.value || '').length > maks) this.value = String(this.value).slice(0, maks);
        },
        noop() {},
    });
    // Helper kecil untuk handler yang sebelumnya memanggil API DOM langsung.
    window.DOM = Object.assign(window.DOM || {}, {
        click(id) {
            const el = document.getElementById(id);
            if (el) el.click();
        },
    });
})();
