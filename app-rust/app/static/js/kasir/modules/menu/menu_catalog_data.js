/**
 * Menu Catalog data loading, polling, arsip, dan restore.
 */
(function () {
    'use strict';

    const mod = {
    async loadCatalog(isSilent = false) {
        const grid = document.getElementById("menu-catalog-grid");
        if (!grid) return;

        if (!isSilent && (!this.items || this.items.length === 0) && typeof Skeleton !== 'undefined') {
            grid.innerHTML = Skeleton.menuCards(8);
        }

        try {
            const isKasir = window.App && App.user && App.user.role === 'kasir';
            const [resActive, resArchived] = await Promise.all([
                window.API.menu.list(),
                isKasir ? Promise.resolve({ success: true, data: [] }) : window.API.menu.listArchived()
            ]);

            const activeData = (resActive && resActive.success) ? (resActive.data || []) : [];
            const archivedData = (resArchived && resArchived.success) ? (resArchived.data || []) : [];

            const newFingerprint = JSON.stringify({ active: activeData, archived: archivedData });
            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah, tidak perlu memutasi DOM
            }
            this._lastFingerprint = newFingerprint;

            if (resActive && resActive.success) {
                this.items = activeData;
            } else if (!isSilent) {
                Toast.error(resActive?.error || "Gagal memuat katalog menu");
            }

            if (resArchived && resArchived.success) {
                this.archivedItems = archivedData;
            } else {
                this.archivedItems = [];
            }

            // Update badge counts
            const activeBadge = document.getElementById("menu-active-count-badge");
            const archivedBadge = document.getElementById("menu-archived-count-badge");
            if (activeBadge) activeBadge.textContent = this.items.length;
            if (archivedBadge) {
                if (isKasir) {
                    archivedBadge.textContent = "0";
                } else {
                    archivedBadge.textContent = this.archivedItems.length;
                }
            }

            this.filterCatalog();
        } catch (error) {
            if (!isSilent) {
                console.error("Koneksi gagal memuat katalog menu:", error);
                Toast.error("Koneksi gagal memuat katalog menu");
                grid.innerHTML = `<div class="col-span-full text-center py-20 text-red-400 text-xs lg:text-base font-semibold">Gagal memuat data menu.</div>`;
            }
        }
    },

    refreshLive() {
        if (App.currentTab !== 'menu') return;

        // Jangan re-render jika sedang membuka modal edit/tambah/restock menu atau checkout
        const modalRestock = document.getElementById("menu-restock-modal");
        const modalForm = document.getElementById("menu-modal");
        const modalLightbox = document.getElementById("menu-lightbox-modal");
        const isAppModalOpen = document.getElementById("app-modal") && !document.getElementById("app-modal").classList.contains("hidden");

        const isFormOpen = (modalRestock && !modalRestock.classList.contains("hidden")) ||
            (modalForm && !modalForm.classList.contains("hidden")) ||
            (modalLightbox && !modalLightbox.classList.contains("hidden")) ||
            isAppModalOpen;

        if (isFormOpen) return;

        return this.loadCatalog(true);
    },
    renderArchivedCatalog(data) {
        const container = document.getElementById("menu-arsip-list");
        if (!container) return;
        ArsipList.onChanged(() => this.loadCatalog());
        ArsipList.mount({ res: "menu", container, items: data || [] });
    },

    async restoreItem(menuId, nama) {
        event?.stopPropagation();
        if (window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses terbatas hanya untuk Administrator");
            return;
        }
        try {
            const res = await window.API.menu.restore(menuId);
            if (res && res.success) {
                Toast.success(res.message || `Menu '${nama}' berhasil dipulihkan`);
                await this.loadCatalog();
            } else {
                Toast.error(res?.error || "Gagal memulihkan menu");
            }
        } catch (error) {
            console.error("Gagal memulihkan menu:", error);
            Toast.error("Gagal memulihkan menu: error koneksi");
        }
    },
    };

    window.__TM_MenuCatalogData = mod;
})();
