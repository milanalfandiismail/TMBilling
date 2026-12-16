// app/static/js/kasir/core/arsip_list_actions.js
(function () {
    const parts = window.__TM_ArsipListParts = window.__TM_ArsipListParts || {};
    Object.assign(parts, {
    async mount({ res, container, items }) {
        const el = typeof container === 'string' ? document.getElementById(container) : container;
        if (!el) return;
        this._refresh = () => this.mount({ res, container });
        try {
            const list = (items || await this.fetch(res)).filter(i => this.match(i));
            el.innerHTML = list.length
                ? this.render({ items: list, res }) + this.totalFooter(list.length, res)
                : `<div class="flex flex-col items-center justify-center py-10 sm:py-14 2xl:py-20 text-neutral-500 bg-[#050505] border border-dashed border-[#1c1c1c] rounded">
                       <svg class="w-8 h-8 2xl:w-10 2xl:h-10 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg><p class="text-xs 2xl:text-sm font-bold uppercase tracking-wider text-neutral-400">${this.esc(this.schemaOf(res).emptyText)}</p><p class="text-[10px] 2xl:text-xs text-neutral-600 mt-0.5">Data yang dipulihkan akan kembali ke tab aslinya</p>
                   </div>`;
        } catch (e) {
            el.innerHTML = `<p class="text-xs text-red-400 px-2.5 py-3">${this.esc(e.message || 'Gagal memuat data arsip')}</p>`;
        }
    },

    render({ items, res }) {
        return this.schemaOf(res).render(items);
    },

    totalFooter(n, res) {
        const unit = this.schemaOf(res).unit || 'Item';
        return `<div id="arsip-total-${res}" class="flex items-center justify-between py-1.5 2xl:py-2.5 px-2.5 2xl:px-4 mt-2 2xl:mt-3 bg-[#050505] border border-[#1c1c1c] rounded text-xs 2xl:text-sm font-mono">
            <span>Total <strong class="text-neutral-100">${n}</strong> ${this.esc(unit)} arsip</span>
        </div>`;
    },

    // variant: table (24-32px ikon tabel), small (game), card (PC), menu (gaya kartu katalog).
    actions(res, item, label, variant = 'table') {
        const size = variant === 'small' || variant === 'card' ? 'w-6 h-6 xl:w-7 xl:h-7' : 'w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8';
        const iconSize = variant === 'small' || variant === 'card' ? 'w-3 h-3' : 'w-3 h-3 sm:w-3.5 sm:h-3.5 2xl:w-4 2xl:h-4';
        const shell = variant === 'menu'
            ? { base: 'p-1 rounded bg-black/85 border border-[#2a2a2a] transition-colors shadow flex items-center justify-center', icon: 'w-3 h-3' }
            : { base: `${size} rounded bg-[#171717] border border-[#262626] transition-colors flex items-center justify-center shrink-0 shadow-sm`, icon: iconSize };
        const arg = this.jsString(label);
        return `<div class="flex items-center justify-end gap-1 sm:gap-1.5">
            <button type="button"  data-on-click="ArsipList.restore" data-on-click-args='${JSON.stringify([res, item.id, arg]).split("'").join("&#39;")}'
                class="${shell.base} text-amber-400 hover:bg-amber-500 hover:text-black" title="Pulihkan">
                <svg class="${shell.icon}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a5 5 0 015 5v1M3 10l4-4M3 10l4 4"></path></svg>
            </button>
            <button type="button"  data-on-click="ArsipList.hapus" data-on-click-args='${JSON.stringify([res, item.id, arg]).split("'").join("&#39;")}'
                class="${shell.base} text-red-400 hover:bg-red-600 hover:text-white" title="Hapus permanen">
                <svg class="${shell.icon}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
        </div>`;
    },

    restore(res, id, label) {
        Modal.confirm(`Pulihkan ${label} dari arsip?`, async () => {
            try {
                await API.request(`/api/v1/kasir/${res}/${id}/restore`, { method: 'POST' });
                Toast.success('Data dipulihkan');
                this._changed();
            } catch (e) {
                Toast.error(e.message || 'Gagal memulihkan data');
            }
        });
    },

    hapus(res, id, label) {
        Modal.confirm(`Hapus permanen ${label}? Tindakan ini tidak bisa dibatalkan.`,
            async () => {
                try {
                    if (res === 'menu') {
                        await API.request(`/api/v1/kasir/menu/${id}/permanent`, { method: 'DELETE' });
                    } else {
                        await API.request(`/api/v1/kasir/${res}/${id}`, {
                            method: 'DELETE',
                            body: JSON.stringify({ confirm: label })
                        });
                    }
                    Toast.success('Data dihapus permanen');
                    this._changed();
                } catch (e) {
                    Toast.error(e.message || 'Gagal menghapus data');
                }
            },
            null,
            { requireCheck: `${label} akan dihapus permanen dan tidak bisa dikembalikan.` });
    },

    _callbacks: [],

    onChanged(cb) {
        this._callbacks = cb ? [cb] : [];
    },

    _changed() {
        if (this._refresh) this._refresh();
        this._callbacks.forEach(cb => { try { cb(); } catch (e) { /* callback opsional */ } });
    }
    });
})();
