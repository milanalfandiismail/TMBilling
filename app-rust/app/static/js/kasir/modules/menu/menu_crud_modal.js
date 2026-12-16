// menu_crud_modal.js
window.__TM_MenuCrudModal = {
    // =========================================================================
    // CRUD MODAL & FORM METHODS
    // =========================================================================

    toggleStokUnlimited(checked) {
        const stokInput = document.getElementById("menu-stok-input");
        if (!stokInput) return;
        if (checked) {
            stokInput.value = "";
            stokInput.disabled = true;
            stokInput.required = false;
            stokInput.placeholder = "Unlimited (\u221E)";
        } else {
            stokInput.disabled = false;
            stokInput.required = true;
            stokInput.placeholder = "Contoh: 50";
        }
    },

    showAddModal() {
        if (window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses terbatas hanya untuk Administrator");
            return;
        }
        const modal = document.getElementById("menu-modal");
        const title = document.getElementById("menu-modal-title");
        const form = document.getElementById("menu-form");
        if (!modal || !title || !form) return;

        this.setupCropperEvents();
        form.reset();
        document.getElementById("menu-id-input").value = "";
        this.clearImageState();
        this.cropperState.isImageModified = false;
        title.textContent = "Tambah Item Baru";
        
        // Reset checkbox unlimited
        const cb = document.getElementById("menu-stok-unlimited");
        if (cb) cb.checked = false;
        const stokInput = document.getElementById("menu-stok-input");
        if (stokInput) {
            stokInput.disabled = false;
            stokInput.required = true;
            stokInput.placeholder = "50";
        }
        modal.classList.remove("hidden");
    },

    showEditModal(menuId, event) {
        event?.stopPropagation();
        if (window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses terbatas hanya untuk Administrator");
            return;
        }
        const menu = this.items.find(m => m.id === menuId);
        if (!menu) return;

        const modal = document.getElementById("menu-modal");
        const title = document.getElementById("menu-modal-title");
        if (!modal || !title) return;

        this.setupCropperEvents();
        document.getElementById("menu-id-input").value = menu.id;
        document.getElementById("menu-nama-input").value = menu.nama;
        document.getElementById("menu-harga-input").value = Utils.formatRawRupiah(menu.harga);

        // Preview / Canvas Cropper state for existing image
        const fileInput = document.getElementById("menu-gambar-input");
        if (fileInput) fileInput.value = "";
        
        this.cropperState.zoom = 1.0;
        this.cropperState.panX = 0;
        this.cropperState.panY = 0;
        this.cropperState.isImageModified = false;

        const zoomSlider = document.getElementById('menu-cropper-zoom-slider');
        if (zoomSlider) zoomSlider.value = 1;
        const zoomText = document.getElementById('menu-zoom-level-text');
        if (zoomText) zoomText.textContent = '1.0x';

        const resolvedImg = menu.gambar_path && window.API ? API.resolveMediaUrl(menu.gambar_path) : (menu.gambar_path || '');
        const editMenuId = String(menu.id);
        const imageLoadToken = (this._editImageLoadToken || 0) + 1;
        this._editImageLoadToken = imageLoadToken;
        if (resolvedImg) {
            this.cropperState.existingImageUrl = resolvedImg;
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                if (this._editImageLoadToken !== imageLoadToken) return;
                const idInput = document.getElementById("menu-id-input");
                const modalEl = document.getElementById("menu-modal");
                if (!idInput || idInput.value !== editMenuId || !modalEl || modalEl.classList.contains("hidden")) return;
                this.cropperState.image = img;
                this.cropperState.isImageModified = false;
                this.renderCropperCanvas();
            };
            img.onerror = () => {
                if (this._editImageLoadToken !== imageLoadToken) return;
                const idInput = document.getElementById("menu-id-input");
                const modalEl = document.getElementById("menu-modal");
                if (!idInput || idInput.value !== editMenuId || !modalEl || modalEl.classList.contains("hidden")) return;
                this.renderCropperCanvas();
            };
            img.src = resolvedImg;
        } else {
            this.clearImageState();
        }

        const cb = document.getElementById("menu-stok-unlimited");
        const stokInput = document.getElementById("menu-stok-input");
        if (menu.stok < 0) {
            if (cb) cb.checked = true;
            if (stokInput) {
                stokInput.value = "";
                stokInput.disabled = true;
                stokInput.required = false;
                stokInput.placeholder = "Unlimited (\u221E)";
            }
        } else {
            if (cb) cb.checked = false;
            if (stokInput) {
                stokInput.value = menu.stok;
                stokInput.disabled = false;
                stokInput.required = true;
                stokInput.placeholder = "50";
            }
        }

        title.textContent = "Edit Item Menu";
        modal.classList.remove("hidden");
    },

    closeModal() {
        const modal = document.getElementById("menu-modal");
        if (modal) modal.classList.add("hidden");
    },
};
