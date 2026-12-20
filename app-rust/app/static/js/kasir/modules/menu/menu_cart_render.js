window.__TM_MenuCartRender = {
    renderCart() {
        const container = document.getElementById("menu-cart-items");
        const totalEl = document.getElementById("menu-cart-total");
        const countBadge = document.getElementById("menu-cart-count-badge");
        const clearBtn = document.getElementById("menu-cart-clear-btn");
        const mobileBar = document.getElementById("menu-mobile-cart-bar");
        const mobileTotal = document.getElementById("menu-mobile-bar-total");
        const mobileCount = document.getElementById("menu-mobile-bar-count");

        if (!container || !totalEl) return;

        const totalItemsCount = this.cart.reduce((sum, c) => sum + c.jumlah, 0);
        if (countBadge) countBadge.textContent = `${totalItemsCount} item`;

        if (clearBtn) {
            if (this.cart.length > 0) clearBtn.classList.remove("hidden");
            else clearBtn.classList.add("hidden");
        }

        if (this.cart.length === 0) {
            container.innerHTML = `<div class="text-center py-10 text-neutral-600 text-xs lg:text-xs xl:text-sm">Keranjang masih kosong</div>`;
            totalEl.textContent = "Rp0";
            if (mobileBar) mobileBar.classList.add("hidden");
            if (typeof this.closeMobileCart === "function") this.closeMobileCart();
            this.updateCardBadges();
            return;
        }

        let total = 0;
        container.innerHTML = this.cart.map(c => {
            const itemTotal = c.menu.harga * c.jumlah;
            total += itemTotal;

            return `
                <div class="bg-[#0a0a0a] border border-[#1c1c1c] hover:border-[#282828] rounded-xl p-2.5 lg:p-3 transition-all group space-y-2">
                    <!-- Baris 1: Nama Menu (Full Width) & Tombol Hapus -->
                    <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0 flex-1">
                            <h5 class="text-xs lg:text-xs xl:text-sm font-bold text-neutral-200 line-clamp-1 truncate" title="${Utils.escapeHtml(c.menu.nama)}">${Utils.escapeHtml(c.menu.nama)}</h5>
                            <span class="text-[10px] xl:text-xs text-neutral-500 font-mono block">${Utils.formatRupiah(c.menu.harga)} <span class="text-neutral-600">/ pcs</span></span>
                        </div>
                        <button  data-on-click="Menu.removeFromCart" data-on-click-args='${JSON.stringify([c.menu.id]).split("'").join("&#39;")}' 
                            class="text-neutral-500 hover:text-red-400 p-1 rounded hover:bg-red-950/30 transition-colors shrink-0" title="Hapus">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                    
                    <!-- Baris 2: Stepper Kuantitas (Kiri) & Subtotal Harga (Kanan) -->
                    <div class="flex items-center justify-between gap-2 pt-2 border-t border-[#181818]">
                        <!-- Stepper Kuantitas -->
                        <div class="flex items-center shrink-0 bg-[#111] border border-[#222] rounded-lg p-0.5">
                            <button  data-on-click="Menu.updateCartQty" data-on-click-args='${JSON.stringify([c.menu.id, c.jumlah - 1]).split("'").join("&#39;")}' 
                                class="w-5 h-5 bg-[#1a1a1a] hover:bg-[#252525] rounded flex items-center justify-center text-xs font-bold text-neutral-400 hover:text-white transition-colors">-</button>
                            <input type="text" inputmode="numeric" pattern="[0-9]*" value="${c.jumlah}" 
                                 data-on-change="Menu.updateCartQty" data-on-change-args='${JSON.stringify([c.menu.id]).split("'").join("&#39;")}' data-on-change-val="value"
                                class="w-7 text-center text-xs font-mono font-bold bg-transparent text-neutral-200 focus:outline-none tabular-nums select-all">
                            <button  data-on-click="Menu.updateCartQty" data-on-click-args='${JSON.stringify([c.menu.id, c.jumlah + 1]).split("'").join("&#39;")}' 
                                class="w-5 h-5 bg-[#1a1a1a] hover:bg-[#252525] rounded flex items-center justify-center text-xs font-bold text-neutral-400 hover:text-white transition-colors">+</button>
                        </div>

                        <!-- Subtotal Harga -->
                        <div class="text-right shrink-0">
                            <div class="text-xs xl:text-sm font-mono font-bold text-emerald-400 tabular-nums">${Utils.formatRupiah(itemTotal)}</div>
                        </div>
                    </div>
                </div>`;
        }).join('');

        const formattedTotal = Utils.formatRupiah(total);
        totalEl.textContent = formattedTotal;

        if (mobileBar) {
            mobileBar.classList.remove("hidden");
            if (mobileTotal) mobileTotal.textContent = formattedTotal;
            if (mobileCount) mobileCount.textContent = `(${totalItemsCount} item)`;
        }
        if (typeof this._syncMobileCartPanel === "function") this._syncMobileCartPanel();

        this.updateCardBadges();
    },

    updateCardBadges() {
        if (this.currentView === 'active' && this.items && this.items.length > 0) {
            this.filterCatalog();
        }
    },
};
