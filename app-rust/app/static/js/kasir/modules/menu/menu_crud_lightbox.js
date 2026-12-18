// menu_crud_lightbox.js
window.__TM_MenuCrudLightbox = {
    // =========================================================================
    // LIGHTBOX FULLSCREEN PREVIEW
    // =========================================================================
    previewFromModal() {
        const canvas = document.getElementById('menu-cropper-canvas');
        if (!canvas || !this.cropperState.image) return;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        const rawNama = document.getElementById('menu-nama-input')?.value?.trim();
        const nama = rawNama || "Preview Makanan / Minuman";
        const hargaRaw = document.getElementById('menu-harga-input')?.value;
        const hargaFormatted = hargaRaw ? `Rp${hargaRaw}` : "";
        this.openLightbox(dataUrl, nama, hargaFormatted);
    },

    openLightbox(imgUrl, nama, harga, event) {
        event?.stopPropagation();
        const modal = document.getElementById("menu-lightbox-modal");
        const img = document.getElementById("menu-lightbox-img");
        const title = document.getElementById("menu-lightbox-title");
        const price = document.getElementById("menu-lightbox-price");
        if (!modal || !img) return;

        img.src = imgUrl;
        if (title) title.textContent = nama || "Foto Produk";
        if (price) price.textContent = harga || "";

        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";

        if (!this._lightboxEscBound) {
            this._lightboxEscBound = true;
            document.addEventListener("keydown", (e) => {
                const activeModal = document.getElementById("menu-lightbox-modal");
                if (e.key === "Escape" && activeModal && !activeModal.classList.contains("hidden")) {
                    this.closeLightbox();
                }
            });
        }
    },

    closeLightbox() {
        const modal = document.getElementById("menu-lightbox-modal");
        if (modal) {
            modal.classList.add("hidden");
            const img = document.getElementById("menu-lightbox-img");
            if (img) img.src = "";
            document.body.style.overflow = "";
        }
    }
};
