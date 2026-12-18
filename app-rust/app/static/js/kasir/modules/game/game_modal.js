// app/static/js/kasir/modules/game/game_modal.js

(function () {
    window.__TM_GameParts = window.__TM_GameParts || {};
    Object.assign(window.__TM_GameParts, {
    // ==================== STATE RESET & MODAL LIFECYCLE ====================

    resetForm() {
        // Reset HTML Form fields
        document.getElementById('form-game-id').value = '';
        const form = document.getElementById('game-form');
        if (form) form.reset();
        
        const fileInput = document.getElementById('form-game-icon');
        if (fileInput) fileInput.value = '';
        
        const customTagInput = document.getElementById('custom-tag-input');
        if (customTagInput) customTagInput.value = '';

        // Reset Categories
        this.selectedCategories = [];
        this.renderSelectedCategoryTags();
        this.renderCategoryQuickPills();

        // Reset Cropper State completely
        this.cropperState = {
            image: null,
            zoom: 1.0,
            panX: 0,
            panY: 0,
            isDragging: false,
            startX: 0,
            startY: 0,
            isImageModified: false,
            existingIconUrl: null
        };

        const zoomSlider = document.getElementById('cropper-zoom-slider');
        if (zoomSlider) zoomSlider.value = 1;
        const zoomText = document.getElementById('zoom-level-text');
        if (zoomText) zoomText.textContent = '1.0x';

        this.renderCropperCanvas();
    },

    openAddModal() {
        this.resetForm();
        document.getElementById('form-game-tipe').value = 'game';
        document.getElementById('form-game-aktif').checked = true;
        document.getElementById('game-modal-title').textContent = 'Tambah Item Baru';
        document.getElementById('game-modal').classList.remove('hidden');
    },

    openEditModal(game) {
        this.resetForm();
        
        document.getElementById('form-game-id').value = game.id;
        document.getElementById('form-game-tipe').value = (game.tipe || 'game').toLowerCase();
        document.getElementById('form-game-nama').value = game.nama || '';
        document.getElementById('form-game-path').value = game.exe_path || '';
        document.getElementById('form-game-argumen').value = game.argumen || '';
        document.getElementById('form-game-aktif').checked = Boolean(game.aktif);
        
        // Populate Categories
        const katList = Array.isArray(game.kategori_list) && game.kategori_list.length > 0 
            ? game.kategori_list 
            : (game.kategori ? game.kategori.split(',').map(k => k.trim()).filter(Boolean) : []);
        this.selectedCategories = [...katList];
        this.renderSelectedCategoryTags();
        this.renderCategoryQuickPills();

        // If game has existing icon, preview it on canvas without marking it as modified
        if (game.icon_url) {
            const defaultIcon = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMWExYTFhIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZpbGw9IiM2NjYiIGR5PSIuM2VtIiBmb250LXNpemU9IjEweHgiIHRleHQtYW5jaG9yPSJtaWRkbGUiPj88L3RleHQ+PC9zdmc+";
            const fullUrl = window.API ? API.resolveMediaUrl(game.icon_url) : game.icon_url;
            this.cropperState.existingIconUrl = fullUrl;
            
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                this.cropperState.image = img;
                this.cropperState.isImageModified = false; // Not modified yet
                this.renderCropperCanvas();
            };
            img.onerror = () => {
                this.renderCropperCanvas();
            };
            img.src = fullUrl;
        }

        const tipeLabel = (game.tipe || 'game').toLowerCase() === 'aplikasi' ? 'Aplikasi' : 'Game';
        document.getElementById('game-modal-title').textContent = `Edit ${tipeLabel}: ${game.nama}`;
        document.getElementById('game-modal').classList.remove('hidden');
    },

    closeModal() {
        document.getElementById('game-modal').classList.add('hidden');
        this.resetForm();
    },
    });
})();
