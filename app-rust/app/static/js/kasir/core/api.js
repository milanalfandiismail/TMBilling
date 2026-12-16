// static/js/kasir/core/api.js
/**
 * Facade; submodul api_*.js harus dimuat sebelum file ini.
 */

const API = {
    base: '',

    // Double-submit: server membandingkan cookie & header, jadi cookie sumber benar
    // (meta bisa basi setelah login ulang di tab lain).
    csrfToken() {
        // Ambil kemunculan TERAKHIR: cookie Path=/ (yang dikirim ke /api/*) diurutkan setelah
        // cookie path sempit sisa versi lain; cookie path sempit tidak ikut terkirim.
        const all = [...document.cookie.matchAll(/(?:^|; )csrf_token=([^;]+)/g)];
        return all.length ? decodeURIComponent(all[all.length - 1][1]) : (document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '');
    },
    async request(url, options = {}) {
        try {
            const method = (options.method || 'GET').toUpperCase();
            const headers = { ...options.headers };



            const isFormData = (typeof FormData !== 'undefined' && options.body instanceof FormData) ||
                (options.body && typeof options.body.append === 'function');
            if (!isFormData && !headers['Content-Type']) {
                headers['Content-Type'] = 'application/json';
            }

            // Tambahkan CSRF Token untuk metode yang mengubah data
            if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
                const csrfToken = API.csrfToken();
                if (csrfToken) {
                    headers['X-CSRFToken'] = csrfToken;
                }
            }

            const res = await fetch(this.base + url, {
                ...options,
                method,
                headers,
                credentials: 'include'
            });
            const txt = await res.text();
            let data;
            try { data = JSON.parse(txt); } catch (e) { data = { error: txt }; }
            if (!res.ok) {
                // Session expired — redirect ke login (hanya 401 unauthenticated, bukan 403)
                if (res.status === 401 && !url.includes('/api/v1/kasir/auth/login') && !url.includes('/api/v1/kasir/auth/check')) {
                    window.location.href = '/kasir/login';
                    return;
                }

                // Jika error adalah belum buka shift (HTTP 400), picu modal buka shift kasir
                if (res.status === 400 && data && data.error && typeof data.error === 'string' && data.error.toLowerCase().includes('buka shift')) {
                    if (window.Shift && typeof window.Shift.showBukaShiftModal === 'function') {
                        window.Shift.showBukaShiftModal();
                    }
                }

                // Cookie CSRF hilang/berubah: muat ulang sekali agar halaman menerbitkan
                // token baru, tanpa perlu clear cookie manual.
                if (res.status === 400 && data && typeof data.error === 'string' && data.error.includes('CSRF')) {
                    if (!sessionStorage.getItem('tm_csrf_reload')) {
                        sessionStorage.setItem('tm_csrf_reload', '1');
                        window.location.reload();
                        return;
                    }
                }
                throw new Error(data.error || `HTTP ${res.status}`);
            }
            sessionStorage.removeItem('tm_csrf_reload');
            return data;
        } catch (err) {
            console.error(`API Error [${url}]:`, err);
            throw err;
        }
    },

    ...window.__TM_ApiParts,

    resolveMediaUrl(url) {
        if (!url || typeof url !== 'string') return '';
        return url;
    }

};

// Session polling — jalan langsung, gak perlu nunggu DOM, hormati tab hidden
(function () {
    if (window._sessionInterval) clearInterval(window._sessionInterval);
    window._sessionInterval = setInterval(function () {
        if (typeof document !== 'undefined' && document.hidden) return;
        var xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/v1/kasir/auth/check', true);
        xhr.withCredentials = true;
        xhr.onload = function () {
            if (xhr.status === 200) {
                try {
                    var data = JSON.parse(xhr.responseText);
                    if (data && data.logged_in === false) {
                        window.location.href = '/kasir/login';
                    }
                } catch (e) {
                    // Hindari redirect palsu jika server merespons non-JSON sementara
                    console.warn('[Session Polling] Respons bukan JSON yang valid:', e);
                }
            }
        };
        xhr.onerror = function () {
            // Hindari redirect ke login saat request dibatalkan browser pada proses reload/refresh
            console.warn('[Session Polling] Jaringan terputus sementara atau request dibatalkan.');
        };
        xhr.send();
    }, 30000);
})();

// Pastikan object API bisa diakses secara global oleh file JS lainnya
window.API = API;
