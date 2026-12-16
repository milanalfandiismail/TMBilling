/**
 * Menu Catalog view, filter, scroll, dan lifecycle state.
 */
(function () {
    'use strict';

    const mod = {
    setupCatalogScroll() {
        const container = document.getElementById("menu-catalog-scroll-container");
        if (!container || this._scrollBound) return;
        this._scrollBound = true;

        // Contain mouse wheel scrolling strictly within catalog container when hovering cards
        container.addEventListener('wheel', (e) => {
            if (e.deltaY === 0) return;
            container.scrollBy({ top: e.deltaY, behavior: 'auto' });
            e.preventDefault();
        }, { passive: false });
    },

    setupCartScroll() {
        const cart = document.getElementById("menu-cart-items");
        if (!cart || this._cartScrollBound) return;
        this._cartScrollBound = true;

        cart.addEventListener('wheel', (e) => {
            if (e.deltaY === 0) return;
            cart.scrollBy({ top: e.deltaY, behavior: 'auto' });
            e.preventDefault();
        }, { passive: false });
    },

    resetState() {
        this.cart = [];
        this.stockFilter = 'all';
        this.renderCart();
        const searchInput = document.getElementById("menu-search-input");
        if (searchInput) searchInput.value = "";
        const clearBtn = document.getElementById("menu-search-clear");
        if (clearBtn) clearBtn.classList.add("hidden");
    },

    async load() {
        try {
            this.setupCropperEvents();
            this.setupCatalogScroll();
            this.setupCartScroll();
            await this.loadCatalog();
        } catch (error) {
            console.error("Gagal inisialisasi modul menu:", error);
        }
    },

    switchView(view) {
        if (view === 'archived' && window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses Arsip Menu hanya untuk Administrator");
            return;
        }

        this.currentView = view;
        const catalogBox = document.getElementById("menu-catalog-scroll-container");
        const arsipBox = document.getElementById("menu-arsip-list");
        if (catalogBox) catalogBox.classList.toggle("hidden", view === "archived");
        if (arsipBox) arsipBox.classList.toggle("hidden", view !== "archived");
        const activeBtn = document.getElementById("menu-tab-active-btn");
        const archivedBtn = document.getElementById("menu-tab-archived-btn");

        const baseBtnClasses = "px-2.5 sm:px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 justify-center w-auto";

        if (view === 'active') {
            if (activeBtn) {
                activeBtn.className = `${baseBtnClasses} bg-neutral-100 text-black shadow-sm`;
                const badge = activeBtn.querySelector('#menu-active-count-badge');
                if (badge) badge.className = "px-1.5 py-0.5 bg-black/10 text-black rounded-full text-[10px] font-mono font-bold";
            }
            if (archivedBtn) {
                archivedBtn.className = `${baseBtnClasses} remote-hide-action text-neutral-400 hover:text-neutral-200 hover:bg-[#171717]`;
                const badge = archivedBtn.querySelector('#menu-archived-count-badge');
                if (badge) badge.className = "px-1.5 py-0.5 bg-[#1c1c1c] text-neutral-400 rounded-full text-[10px] font-mono font-bold";
            }
        } else {
            if (activeBtn) {
                activeBtn.className = `${baseBtnClasses} text-neutral-400 hover:text-neutral-200 hover:bg-[#171717]`;
                const badge = activeBtn.querySelector('#menu-active-count-badge');
                if (badge) badge.className = "px-1.5 py-0.5 bg-[#1c1c1c] text-neutral-400 rounded-full text-[10px] font-mono font-bold";
            }
            if (archivedBtn) {
                archivedBtn.className = `${baseBtnClasses} remote-hide-action bg-amber-400 text-black shadow-sm`;
                const badge = archivedBtn.querySelector('#menu-archived-count-badge');
                if (badge) badge.className = "px-1.5 py-0.5 bg-black/15 text-black rounded-full text-[10px] font-mono font-bold";
            }
        }

        this.filterCatalog();
    },

    setStockFilter(filter) {
        this.stockFilter = filter;
        const btnAll = document.getElementById("menu-filter-stock-all");
        const btnAvail = document.getElementById("menu-filter-stock-available");
        const btnOut = document.getElementById("menu-filter-stock-out");

        const activeClasses = "px-2.5 py-1 rounded text-neutral-100 bg-[#1f1f1f] border border-[#2a2a2a] font-medium transition-colors";
        const inactiveClasses = "px-2.5 py-1 rounded text-neutral-400 hover:text-neutral-200 hover:bg-[#171717] font-medium transition-colors";

        if (btnAll) btnAll.className = filter === 'all' ? activeClasses : inactiveClasses;
        if (btnAvail) btnAvail.className = filter === 'available' ? activeClasses : inactiveClasses;
        if (btnOut) btnOut.className = filter === 'out_of_stock' ? activeClasses : inactiveClasses;

        this.filterCatalog();
    },

    clearSearch() {
        const input = document.getElementById("menu-search-input");
        if (input) {
            input.value = "";
            input.focus();
        }
        const clearBtn = document.getElementById("menu-search-clear");
        if (clearBtn) clearBtn.classList.add("hidden");
        this.filterCatalog();
    },
    filterCatalog() {
        const searchInput = document.getElementById("menu-search-input");
        const query = searchInput?.value?.toLowerCase() || "";
        const clearBtn = document.getElementById("menu-search-clear");
        if (clearBtn) {
            if (query) clearBtn.classList.remove("hidden");
            else clearBtn.classList.add("hidden");
        }

        const itemsToFilter = this.currentView === 'active' ? this.items : this.archivedItems;
        const filtered = itemsToFilter.filter(m => {
            const matchesQuery = !query || m.nama.toLowerCase().includes(query);
            if (!matchesQuery) return false;

            if (this.currentView === 'active') {
                if (this.stockFilter === 'available') {
                    return m.stok < 0 || m.stok > 0;
                } else if (this.stockFilter === 'out_of_stock') {
                    return m.stok >= 0 && m.stok === 0;
                }
            }
            return true;
        });

        if (this.currentView === 'active') {
            this.renderCatalog(filtered);
        } else {
            this.renderArchivedCatalog(filtered);
        }
    },
    };

    window.__TM_MenuCatalogView = mod;
})();
