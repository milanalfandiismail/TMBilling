/* Member Dashboard - utility & formatter */

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDuration(minutes) {
    const m = Math.max(0, Number(minutes) || 0);
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return h > 0 ? `${h}j ${rem}m` : `${rem}m`;
}

function formatRupiah(amount) {
    return 'Rp' + (Number(amount) || 0).toLocaleString('id-ID');
}

function formatJenisTx(jenis) {
    const map = {
        beli_paket_guest: 'Beli Paket - Tambah Waktu',
        beli_paket_member: 'Beli Paket - Tambah Waktu',
        tambah_waktu_sesi: 'Beli Paket - Tambah Waktu',
        tambah_waktu_guest: 'Beli Paket - Tambah Waktu',
        refund_paket: 'Refund',
        blackout_refund: 'Refund'
    };
    return map[jenis] || jenis || '-';
}

function getCsrfToken() {
    return ([...document.cookie.matchAll(/(?:^|; )csrf_token=([^;]+)/g)].pop() || [])[1]
        || document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
        || '';
}

function notifyUser(type, message) {
    if (typeof showToast === 'function') {
        showToast(type, message);
    } else if (typeof Toast !== 'undefined' && typeof Toast[type] === 'function') {
        Toast[type](message);
    }
}
