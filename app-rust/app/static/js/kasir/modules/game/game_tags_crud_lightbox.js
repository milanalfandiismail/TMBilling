// app/static/js/kasir/modules/game/game_tags_crud_lightbox.js
(function () {
    const ns = window.__TM_GameTagsCrudParts = window.__TM_GameTagsCrudParts || {};
    ns.lightbox = {
    // ==================== LIGHTBOX FULLSCREEN PREVIEW ====================
    previewFromModal() {
        const canvas = document.getElementById('cropper-canvas');
        if (!canvas || !this.cropperState.image) return;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        const rawNama = document.getElementById('form-game-nama')?.value?.trim();
        const nama = rawNama || "Preview Cover Art";
        const tipe = document.getElementById('form-game-tipe')?.value || "game";
        const kategori = this.selectedCategories.join(', ');
        this.openLightbox(dataUrl, nama, tipe, kategori);
    },

    openLightbox(iconUrl, nama, tipe, kategori, evt) {
        evt?.stopPropagation();
        const modal = document.getElementById("game-lightbox-modal");
        const img = document.getElementById("game-lightbox-img");
        const title = document.getElementById("game-lightbox-title");
        const badge = document.getElementById("game-lightbox-badge");
        const katSpan = document.getElementById("game-lightbox-kategori");
        if (!modal || !img) return;

        img.src = iconUrl;
        if (title) title.textContent = nama || "Cover Art";
        
        const isApp = (tipe || 'game').toLowerCase() === 'aplikasi';
        if (badge) {
            badge.textContent = isApp ? 'Aplikasi' : 'Game';
            badge.className = isApp 
                ? 'px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold rounded-lg uppercase tracking-wider'
                : 'px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-lg uppercase tracking-wider';
        }

        if (katSpan) {
            katSpan.textContent = kategori ? `Genre / Kategori: ${kategori}` : '';
        }

        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";

        if (!this._lightboxEscBound) {
            this._lightboxEscBound = true;
            document.addEventListener("keydown", (e) => {
                if (e.key === "Escape" && !modal.classList.contains("hidden")) {
                    this.closeLightbox();
                }
            });
        }
    },

    closeLightbox() {
        const modal = document.getElementById("game-lightbox-modal");
        if (modal) {
            modal.classList.add("hidden");
            const img = document.getElementById("game-lightbox-img");
            if (img) img.src = "";
            document.body.style.overflow = "";
        }
    }
    };
})();
