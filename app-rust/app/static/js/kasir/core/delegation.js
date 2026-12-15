// Delegasi event: pengganti handler inline (onclick="...") agar CSP tanpa unsafe-inline.
// Atribut: data-on-click="Modul.fungsi" data-on-click-args='["teks", 1]'
// Urutan argumen: isi JSON lalu objek event. this = elemen pemicu.
(function () {
    'use strict';

    const EVENTS = ['click', 'dblclick', 'change', 'input', 'submit', 'keydown', 'keyup', 'blur', 'focus', 'contextmenu', 'mousedown', 'dragstart', 'dragend', 'dragover', 'dragleave', 'drop', 'error'];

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
            // Args non-JSON terbatas (event/this/this.*) diurai tanpa eval agar CSP tanpa unsafe-eval.
            return bacaEkspresi(teks, el, ev);
        }
    }

    function pecahArgumen(teks) {
        const isi = teks.trim().replace(/^\[/, '').replace(/\]$/, '');
        const hasil = [];
        let buf = '';
        let kutip = '';
        for (const ch of isi) {
            if (kutip) { buf += ch; if (ch === kutip) kutip = ''; continue; }
            if (ch === '"' || ch === "'") { kutip = ch; buf += ch; continue; }
            if (ch === ',') { hasil.push(buf); buf = ''; continue; }
            buf += ch;
        }
        if (buf.trim() !== '') hasil.push(buf);
        return hasil.map((s) => s.trim()).filter((s) => s !== '');
    }

    function nilaiEkspresi(token, el, ev) {
        if (token === 'event' || token === '$event') return ev;
        if (token === 'this') return el;
        if (token === 'true') return true;
        if (token === 'false') return false;
        if (token === 'null') return null;
        if (/^-?\d+(?:\.\d+)?$/.test(token)) return Number(token);
        if ((token[0] === '"' && token.endsWith('"')) || (token[0] === "'" && token.endsWith("'"))) {
            return token.slice(1, -1);
        }
        if (token.indexOf('this.') === 0) {
            return token.slice(5).split('.').reduce((o, k) => (o == null ? undefined : o[k]), el);
        }
        console.warn('[delegation] argumen tidak didukung', token);
        return undefined;
    }

    function bacaEkspresi(teks, el, ev) {
        return pecahArgumen(teks).map((token) => nilaiEkspresi(token, el, ev));
    }

    function jalankan(ev) {
        const el = ev.target && ev.target.closest
            ? ev.target.closest('[data-on-' + ev.type + ']')
            : null;
        if (!el) return;
        const nama = el.getAttribute('data-on-' + ev.type);
        if (nama && nama.indexOf('this.') === 0) {
            const metode = el[nama.slice(5)];
            if (typeof metode === 'function') { metode.call(el, ev); return; }
        }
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
        if (nama === 'DOM.chain') fn.apply(el, argumen);
        else fn.apply(pemilik || el, argumen.concat([ev]));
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
        chain() {
            const el = this;
            const daftar = [];
            for (let i = 0; i < arguments.length; i++) {
                const arg = arguments[i];
                if (!Array.isArray(arg)) continue;
                const kandidat = typeof arg[0] === 'string' ? [arg] : arg;
                kandidat.forEach(function (pasangan) {
                    if (Array.isArray(pasangan) && typeof pasangan[0] === 'string') {
                        daftar.push([pasangan[0], Array.isArray(pasangan[1]) ? pasangan[1] : []]);
                    }
                });
            }
            daftar.forEach(function (pasangan) {
                const nama = pasangan[0];
                const args = pasangan[1];
                const fn = ambil(nama);
                const titik = String(nama || '').lastIndexOf('.');
                const pemilik = titik > 0 ? ambil(nama.slice(0, titik)) : null;
                if (typeof fn === 'function') fn.apply(pemilik || el, args.concat([el]));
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
    // Fallback gambar: pengganti inline onerror (Task 3 rencana CSP).
    window.gambarGagal = function (src, el) {
        if (!el) return;
        el.onerror = null;
        el.src = src;
    };
    window.sembunyikanGambar = function (el) {
        if (el) el.style.display = 'none';
    };
})();