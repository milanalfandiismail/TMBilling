// app/static/js/kasir/modules/game/game_tags_crud_kategori.js
(function () {
    const ns = window.__TM_GameTagsCrudParts = window.__TM_GameTagsCrudParts || {};
    ns.kategori = {
    openModal() {
        this.renderTable();
        document.getElementById('kategori-modal').classList.remove('hidden');
    },
    
    closeModal() {
        document.getElementById('kategori-modal').classList.add('hidden');
    },
    
    renderTable() {
        const tbody = document.getElementById('kategori-table-body');
        const empty = document.getElementById('kategori-empty');
        if (GameManagement.categories.length === 0) {
            tbody.innerHTML = '';
            empty.classList.remove('hidden');
            return;
        }
        
        empty.classList.add('hidden');
        let html = '';
        GameManagement.categories.forEach(c => {
            html += `
                <tr class="hover:bg-[#121212] transition-colors block lg:table-row py-3 lg:py-0 border-b border-[#1c1c1c] last:border-b-0 lg:border-b-0">
                    <td class="px-3 lg:max-xl:px-4 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-3 font-bold text-neutral-200 block lg:table-cell text-left text-xs lg:max-xl:text-xs xl:text-base">${Utils.escapeHtml(c.nama)}</td>
                    <td class="px-3 lg:max-xl:px-4 xl:px-4 py-2 lg:max-xl:py-2.5 xl:py-3 text-right block lg:table-cell">
                        <div class="flex justify-end gap-1.5 mt-2 lg:mt-0">
                            <button  data-on-click="KategoriManagement.delete" data-on-click-args='${JSON.stringify([c.id, c.nama]).split("'").join("&#39;")}' class="w-7 h-7 lg:max-xl:w-7 lg:max-xl:h-7 xl:w-8 xl:h-8 rounded bg-[#171717] border border-[#262626] text-red-400 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center" title="Hapus">
                                <svg class="w-3.5 h-3.5 lg:max-xl:w-3.5 lg:max-xl:h-3.5 xl:w-4 xl:h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    },
    
    async addKategori(e) {
        e.preventDefault();
        const input = document.getElementById('form-kategori-nama');
        const nama = input.value.trim();
        if (!nama) return;
        try {
            const res = await API.request('/api/v1/kasir/game/kategori', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nama })
            });
            if (res.success) {
                Toast.success(res.message);
                input.value = '';
                await GameManagement.fetchCategories();
                this.renderTable();
            } else {
                Toast.error(res.error);
            }
        } catch (err) {
            Toast.error('Terjadi kesalahan');
        }
    },
    
    async delete(id, nama) {
        if (!confirm(`Hapus kategori "${nama}"?`)) return;
        try {
            const res = await API.request(`/api/v1/kasir/game/kategori/${id}`, { method: 'DELETE' });
            if (res.success) {
                Toast.success(res.message);
                await GameManagement.fetchCategories();
                this.renderTable();
            } else {
                Toast.error(res.error);
            }
        } catch (err) {
            Toast.error('Terjadi kesalahan');
        }
    }
};
})();
