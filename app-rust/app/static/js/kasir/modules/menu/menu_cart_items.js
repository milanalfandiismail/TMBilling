window.__TM_MenuCartItems = {
    addToCart(menuId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const menu = this.items.find(m => m.id === menuId);
        if (!menu) return;

        const isUnlimited = menu.stok < 0;
        if (!isUnlimited && menu.stok <= 0) {
            Toast.error(`Stok '${menu.nama}' habis. Silakan lakukan Restock terlebih dahulu.`);
            this.showRestockModal(menuId);
            return;
        }

        const cartItem = this.cart.find(c => c.menu.id === menuId);
        if (cartItem) {
            const isUnlimited = menu.stok < 0;
            if (!isUnlimited && cartItem.jumlah >= menu.stok) {
                Toast.error(`Stok '${menu.nama}' tidak mencukupi untuk ditambah lagi`);
                return;
            }
            cartItem.jumlah++;
        } else {
            this.cart.push({ menu, jumlah: 1 });
        }

        this.renderCart();
    },

    decrementCart(menuId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const cartItem = this.cart.find(c => c.menu.id === menuId);
        if (!cartItem) return;

        if (cartItem.jumlah > 1) {
            cartItem.jumlah--;
            this.renderCart();
        } else {
            this.removeFromCart(menuId);
        }
    },

    removeFromCart(menuId) {
        this.cart = this.cart.filter(c => c.menu.id !== menuId);
        this.renderCart();
    },

    updateCartQty(menuId, newQty) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const cartItem = this.cart.find(c => c.menu.id === menuId);
        if (!cartItem) return;

        newQty = parseInt(newQty) || 0;
        if (newQty <= 0) {
            this.removeFromCart(menuId);
            return;
        }

        const isUnlimited = cartItem.menu.stok < 0;
        if (!isUnlimited && cartItem.menu.stok <= 0) {
            Toast.error(`Stok '${cartItem.menu.nama}' habis. Silakan lakukan Restock terlebih dahulu.`);
            this.removeFromCart(menuId);
            return;
        }
        if (!isUnlimited && newQty > cartItem.menu.stok) {
            Toast.error(`Stok '${cartItem.menu.nama}' hanya tersedia ${cartItem.menu.stok}`);
            cartItem.jumlah = cartItem.menu.stok;
        } else {
            cartItem.jumlah = newQty;
        }

        this.renderCart();
    },
};
