// app/static/js/kasir/core/arsip_list_core.js
(function () {
    const parts = window.__TM_ArsipListParts = window.__TM_ArsipListParts || {};
    Object.assign(parts, {
    _refresh: null,

    PILL_BASE: 'px-2.5 py-1 rounded text-[11px] ',
    PILL_ON: 'bg-neutral-100 text-black font-bold',
    PILL_OFF: 'text-neutral-400 hover:text-neutral-200 hover:bg-[#171717] font-medium',

    esc(value) {
        return (typeof Utils !== 'undefined' && Utils.escapeHtml)
            ? Utils.escapeHtml(value == null ? '' : String(value))
            : String(value == null ? '' : value);
    },

    jsString(text) {
        return String(text == null ? '' : text).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    },

    // Shell tabel identik dengan tabel aktif; headerclHas = class baris <tr> thead.
    tableShell(headHtml, rowsHtml, theadCls, tableCls = 'w-full text-xs 2xl:text-sm') {
        return `<div class="overflow-x-auto w-full border border-[#1c1c1c] rounded">
            <table class="${tableCls}">
                <thead><tr class="${theadCls}">${headHtml}</tr></thead>
                <tbody class="divide-y divide-[#1a1a1a]">${rowsHtml}</tbody>
            </table>
        </div>`;
    },

    schemaOf(res) {
        return this.SCHEMA[res] || { emptyText: 'Belum ada data diarsipkan', render: () => '' };
    },

    async fetch(key) {
        const items = await this.loadAll();
        return items[key] || [];
    },

    async loadAll() {
        const payload = await API.request('/api/v1/kasir/arsip/');
        return payload.data || {};
    },

    filter: { grup: null, tipe: null, kategori: null },

    // '' / undefined dari pill yang belum dipilih jangan sampai jadi 0 dan menyaring semua baris.
    setGrup(value) {
        this.filter.grup = (value === '' || value === null || value === undefined) ? null : Number(value);
    },

    match(item) {
        const { grup, tipe, kategori } = this.filter;
        // Grup & menu tidak punya grup_id; keduanya tidak ikut disaring pill grup.
        if (grup !== null && item.grup_id !== undefined && item.grup_id !== null
            && Number(item.grup_id) !== Number(grup)) return false;
        if (tipe !== null && tipe !== 'all' && item.tipe !== tipe) return false;
        if (kategori !== null && kategori !== 'all') {
            const list = item.kategori_list || (item.kategori ? String(item.kategori).split(',') : []);
            const names = list.map(k => String(k).trim().toLowerCase());
            if (!names.includes(String(kategori).toLowerCase())) return false;
        }
        return true;
    },

    // Jumlah per grup untuk pill — sumbernya data mode yang sedang tampil.
    counts(items) {
        const counts = {};
        (items || []).forEach(i => {
            if (i.grup_id === null || i.grup_id === undefined) return;
            const key = String(i.grup_id);
            counts[key] = (counts[key] || 0) + 1;
        });
        return counts;
    },
    });
})();
