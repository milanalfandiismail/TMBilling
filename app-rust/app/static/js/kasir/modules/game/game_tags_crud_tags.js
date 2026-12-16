// app/static/js/kasir/modules/game/game_tags_crud_tags.js
(function () {
    const ns = window.__TM_GameTagsCrudParts = window.__TM_GameTagsCrudParts || {};
    ns.tags = {
    renderSelectedCategoryTags() {
        const container = document.getElementById('selected-category-tags');
        const countBadge = document.getElementById('selected-count-badge');
        if (!container) return;

        if (this.selectedCategories.length === 0) {
            container.innerHTML = '<span class="text-[11px] text-neutral-600 italic px-1" id="category-placeholder-text">Klik pil di bawah atau ketik tag...</span>';
            if (countBadge) countBadge.textContent = '0 terpilih';
            return;
        }

        if (countBadge) countBadge.textContent = `${this.selectedCategories.length} terpilih`;

        let html = '';
        this.selectedCategories.forEach(tag => {
            html += `
                <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold">
                    <span>${Utils.escapeHtml(tag)}</span>
                    <button type="button"  data-on-click="GameManagement.removeCategoryTag" data-on-click-args='${JSON.stringify([tag]).split("'").join("&#39;")}' class="text-emerald-400/70 hover:text-emerald-200 hover:bg-emerald-500/20 rounded px-1 leading-none transition-colors">
                        ×
                    </button>
                </span>
            `;
        });
        container.innerHTML = html;
    },

    renderCategoryQuickPills() {
        const container = document.getElementById('category-quick-pills');
        if (!container) return;

        let html = '';
        this.categories.forEach(c => {
            const isSelected = this.selectedCategories.includes(c.nama);
            const activeClass = isSelected 
                ? 'bg-emerald-500 text-black font-bold shadow-sm' 
                : 'bg-[#141414] hover:bg-[#202020] text-neutral-300 border border-[#222]';
            html += `
                <button type="button"  data-on-click="GameManagement.toggleCategoryPill" data-on-click-args='${JSON.stringify([c.nama]).split("'").join("&#39;")}'
                    class="px-2 py-0.5 rounded text-[10px] transition-all flex items-center gap-1 ${activeClass}">
                    <span>${Utils.escapeHtml(c.nama)}</span>
                    ${isSelected ? '<span>✓</span>' : '<span>+</span>'}
                </button>
            `;
        });
        container.innerHTML = html || '<span class="text-[10px] text-neutral-600">Belum ada kategori master.</span>';
    },

    toggleCategoryPill(nama) {
        if (this.selectedCategories.includes(nama)) {
            this.removeCategoryTag(nama);
        } else {
            this.addCategoryTag(nama);
        }
    },

    addCategoryTag(nama) {
        const trimmed = nama.trim();
        if (!trimmed) return;
        if (!this.selectedCategories.includes(trimmed)) {
            this.selectedCategories.push(trimmed);
            this.renderSelectedCategoryTags();
            this.renderCategoryQuickPills();
        }
    },

    removeCategoryTag(nama) {
        this.selectedCategories = this.selectedCategories.filter(t => t !== nama);
        this.renderSelectedCategoryTags();
        this.renderCategoryQuickPills();
    },

    handleCustomTagKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.addCustomTagFromInput();
        }
    },

    addCustomTagFromInput() {
        const input = document.getElementById('custom-tag-input');
        if (!input) return;
        const val = input.value.trim();
        if (val) {
            // Support comma separated input in custom tag
            val.split(',').forEach(tag => {
                if (tag.trim()) this.addCategoryTag(tag.trim());
            });
            input.value = '';
        }
    },
    };
})();
