/**
 * Menu Catalog aksi mobile dan modal restock stok.
 */
(function () {
    'use strict';

    const mod = {
    showMobileActions(menuId) {
        if (window.event) window.event.stopPropagation();
        const menu = this.items.find(m => m.id === menuId);
        if (!menu) return;

        const isUnlimited = menu.stok < 0;
        const escapedName = Utils.escapeHtml(menu.nama || '');
        const resolvedImg = menu.gambar_path && window.API ? API.resolveMediaUrl(menu.gambar_path) : (menu.gambar_path || '');

        const modalHtml = `
            <div id="menu-mobile-actions-modal" class="bg-[#111] border border-[#262626] rounded-2xl p-4 max-w-sm w-[calc(100%-2rem)] mx-auto my-auto shadow-2xl space-y-4">
                <div class="flex items-center justify-between border-b border-[#222] pb-3">
                    <div class="min-w-0 flex-1 pr-2">
                        <span class="text-[10px] font-mono uppercase text-emerald-400 font-bold tracking-wider">Kelola Menu</span>
                        <h3 class="text-sm font-bold text-neutral-100 truncate">${escapedName}</h3>
                        <span class="text-xs text-neutral-400 font-mono">${Utils.formatRupiah(menu.harga)} • ${isUnlimited ? 'Unlimited' : `Stok: ${menu.stok}`}</span>
                    </div>
                    <button  data-on-click="Modal.closeModal" class="w-8 h-8 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-neutral-400 hover:text-white flex items-center justify-center text-lg">&times;</button>
                </div>

                <div class="space-y-2">
                    ${!isUnlimited ? `
                    <button type="button"  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Menu.showRestockModal", [menu.id]]]).split("'").join("&#39;")}' 
                        class="w-full py-2.5 px-3 bg-[#181818] hover:bg-[#222] border border-[#2e2e2e] text-emerald-400 font-bold rounded-xl flex items-center gap-2.5 text-xs transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"></path></svg>
                        <span>Tambah Stok (Restock)</span>
                    </button>` : ''}

                    <button type="button"  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Menu.showEditModal", [menu.id]]]).split("'").join("&#39;")}' 
                        class="w-full py-2.5 px-3 bg-[#181818] hover:bg-[#222] border border-[#2e2e2e] text-neutral-200 font-bold rounded-xl flex items-center gap-2.5 text-xs transition-colors">
                        <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                        <span>Edit Nama, Harga & Foto</span>
                    </button>

                    ${resolvedImg ? `
                    <button type="button"  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Menu.openLightbox", [resolvedImg, escapedName, Utils.formatRupiah(menu.harga)]]]).split("'").join("&#39;")}' 
                        class="w-full py-2.5 px-3 bg-[#181818] hover:bg-[#222] border border-[#2e2e2e] text-neutral-200 font-bold rounded-xl flex items-center gap-2.5 text-xs transition-colors">
                        <svg class="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                        <span>Lihat Foto Fullscreen</span>
                    </button>` : ''}

                    <button type="button"  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Menu.deleteItem", [menu.id, escapedName]]]).split("'").join("&#39;")}' 
                        class="w-full py-2.5 px-3 bg-[#181818] hover:bg-amber-950/40 border border-[#2e2e2e] hover:border-amber-800 text-amber-400 font-bold rounded-xl flex items-center gap-2.5 text-xs transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                        <span>Arsipkan Menu</span>
                    </button>

                    <button type="button"  data-on-click='DOM.chain' data-on-click-args='${JSON.stringify([["Modal.closeModal", []], ["Menu.hardDeleteItem", [menu.id, escapedName]]]).split("'").join("&#39;")}' 
                        class="w-full py-2.5 px-3 bg-[#181818] hover:bg-red-950/40 border border-[#2e2e2e] hover:border-red-800 text-red-400 font-bold rounded-xl flex items-center gap-2.5 text-xs transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        <span>Hapus Permanen</span>
                    </button>
                </div>
            </div>
        `;
        Modal.show(modalHtml);
    },

    showRestockModal(menuId) {
        event?.stopPropagation();
        const menu = this.items.find(m => m.id === menuId);
        if (!menu) return;

        const isUnlimited = menu.stok < 0;
        if (isUnlimited) {
            Toast.info(`Menu '${menu.nama}' berstatus stok Unlimited (tidak terbatas)`);
            return;
        }

        const modal = document.getElementById("menu-restock-modal");
        const idInput = document.getElementById("menu-restock-id");
        const namaEl = document.getElementById("menu-restock-nama");
        const currStockEl = document.getElementById("menu-restock-current-stock");
        const qtyInput = document.getElementById("menu-restock-qty-input");
        const notesInput = document.getElementById("menu-restock-notes-input");

        if (idInput) idInput.value = menu.id;
        if (namaEl) namaEl.textContent = menu.nama;
        if (currStockEl) currStockEl.textContent = `${menu.stok} unit`;
        if (qtyInput) qtyInput.value = "10";
        if (notesInput) notesInput.value = "";

        this.calculateRestockPreview();
        if (modal) modal.classList.remove("hidden");
        if (qtyInput) {
            setTimeout(() => {
                qtyInput.focus();
                qtyInput.select();
            }, 50);
        }
    },

    closeRestockModal() {
        const modal = document.getElementById("menu-restock-modal");
        if (modal) modal.classList.add("hidden");
    },

    quickAddRestock(amount) {
        const qtyInput = document.getElementById("menu-restock-qty-input");
        if (!qtyInput) return;
        const current = parseInt(qtyInput.value) || 0;
        qtyInput.value = current + amount;
        this.calculateRestockPreview();
    },

    calculateRestockPreview() {
        const idInput = document.getElementById("menu-restock-id");
        const qtyInput = document.getElementById("menu-restock-qty-input");
        const previewEl = document.getElementById("menu-restock-preview-total");
        if (!idInput || !qtyInput || !previewEl) return;

        const menuId = parseInt(idInput.value);
        const menu = this.items.find(m => m.id === menuId);
        if (!menu) return;

        const addQty = parseInt(qtyInput.value) || 0;
        const total = (menu.stok >= 0 ? menu.stok : 0) + addQty;
        previewEl.textContent = `${total} unit (+${addQty})`;
    },

    async submitRestock(event) {
        event?.preventDefault();
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;

        const idInput = document.getElementById("menu-restock-id");
        const qtyInput = document.getElementById("menu-restock-qty-input");
        const notesInput = document.getElementById("menu-restock-notes-input");
        const btnSave = document.getElementById("menu-btn-save-restock");

        if (!idInput || !qtyInput) return;
        const menuId = parseInt(idInput.value);
        const qty = parseInt(qtyInput.value);
        const catatan = notesInput ? notesInput.value.trim() : "";

        if (isNaN(qty) || qty <= 0) {
            Toast.error("Jumlah penambahan stok harus minimal 1");
            return;
        }

        try {
            if (btnSave) {
                btnSave.disabled = true;
                btnSave.textContent = "Menyimpan...";
            }

            const res = await window.API.menu.tambahStok(menuId, qty, catatan);
            if (res && res.success) {
                Toast.success(res.message || "Stok berhasil ditambahkan!");
                this.closeRestockModal();
                await this.loadCatalog();
            } else {
                Toast.error(res?.error || "Gagal menambahkan stok");
            }
        } catch (error) {
            console.error("Gagal submit tambah stok:", error);
            Toast.error("Gagal menambahkan stok: error koneksi");
        } finally {
            if (btnSave) {
                btnSave.disabled = false;
                btnSave.innerHTML = `
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                    Simpan Tambah Stok
                `;
            }
        }
    },
    };

    window.__TM_MenuCatalogRestock = mod;
})();
