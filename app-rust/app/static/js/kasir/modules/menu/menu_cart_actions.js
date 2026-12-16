window.__TM_MenuCartActions = {
    scrollToCart() {
        const cartSec = document.getElementById('menu-cart-section');
        if (cartSec) {
            cartSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    clearCart() {
        if (!this.cart || this.cart.length === 0) return;
        this.cart = [];
        this.renderCart();
        if (window.Toast) Toast.info("Keranjang belanja dikosongkan");
    },
};
