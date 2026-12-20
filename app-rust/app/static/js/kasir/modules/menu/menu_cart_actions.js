window.__TM_MenuCartActions = {
    _mobileCartOpen: false,

    scrollToCart() {
        // Kompatibilitas: scroll tidak lagi membuka panel keranjang mobile.
    },

    openMobileCart() {
        this._mobileCartOpen = true;
        this._syncMobileCartPanel();
    },

    closeMobileCart() {
        this._mobileCartOpen = false;
        this._syncMobileCartPanel();
    },

    toggleMobileCart() {
        this._mobileCartOpen = !this._mobileCartOpen;
        this._syncMobileCartPanel();
        if (this._mobileCartOpen && typeof this.renderCart === "function") {
            this.renderCart();
        }
    },

    _syncMobileCartPanel() {
        if (typeof window !== "undefined") this._bindMobileCartResize();
        const section = document.getElementById("menu-cart-section");
        if (!section) return;
        const isMobile = window.innerWidth < 1024;
        const isOpen = isMobile && !!this._mobileCartOpen;
        section.classList.toggle("hidden", isMobile && !isOpen);
        [
            "fixed", "inset-x-2.5", "bottom-20", "z-40",
            "max-h-[75vh]", "overflow-y-auto", "rounded-xl",
            "bg-[#050505]", "border", "border-[#1c1c1c]",
            "shadow-2xl", "p-2"
        ].forEach((cls) => section.classList.toggle(cls, isOpen));
    },

    _bindMobileCartResize() {
        if (this._mobileCartResizeBound) return;
        this._mobileCartResizeBound = true;
        const owner = this;
        window.addEventListener("resize", () => {
            owner._syncMobileCartPanel();
            if (owner._mobileCartOpen && owner.cart && owner.cart.length > 0 && typeof owner.renderCart === "function") {
                owner.renderCart();
            }
        });
    },

    clearCart() {
        if (!this.cart || this.cart.length === 0) return;
        this.cart = [];
        this.renderCart();
        if (window.Toast) Toast.info("Keranjang belanja dikosongkan");
    },
};
