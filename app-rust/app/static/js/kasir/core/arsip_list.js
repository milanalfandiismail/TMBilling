// app/static/js/kasir/core/arsip_list.js
// Renderer arsip bersama. Markup tiap resource menyalin tampilan aktifnya
// (tabel/kartu, warna, badge) supaya arsip terlihat persis sama; hanya sel aksi
// yang berganti menjadi Pulihkan + Hapus permanen.
const ArsipList = (() => {
    const p = window.__TM_ArsipListParts || {};
    return {
        _refresh: p._refresh,
        PILL_BASE: p.PILL_BASE,
        PILL_ON: p.PILL_ON,
        PILL_OFF: p.PILL_OFF,
        SCHEMA: p.SCHEMA,
        esc: p.esc,
        jsString: p.jsString,
        tableShell: p.tableShell,
        schemaOf: p.schemaOf,
        fetch: p.fetch,
        loadAll: p.loadAll,
        filter: p.filter,
        setGrup: p.setGrup,
        match: p.match,
        counts: p.counts,
        mount: p.mount,
        _states: p._states,
        _activeKey: p._activeKey,
        _stateKey: p._stateKey,
        _state: p._state,
        _renderState: p._renderState,
        perPageFor: p.perPageFor,
        paginationFooter: p.paginationFooter,
        nextPage: p.nextPage,
        prevPage: p.prevPage,
        render: p.render,
        totalFooter: p.totalFooter,
        actions: p.actions,
        restore: p.restore,
        hapus: p.hapus,
        _callbacks: p._callbacks,
        onChanged: p.onChanged,
        _changed: p._changed
    };
})();
window.ArsipList = ArsipList;
