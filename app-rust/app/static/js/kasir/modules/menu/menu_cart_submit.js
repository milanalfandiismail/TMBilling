window.__TM_MenuCartSubmit = {
    async submitPembayaran() {
        if (this._isSubmitting) return;
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        const tunaiInput = document.getElementById('payment-tunai-input');
        const tunai = parseInt(tunaiInput?.value.replace(/\D/g, '')) || 0;
        const total = this._checkoutTotal;
        const kembalian = tunai - total;
        if (tunai < total || total <= 0) return;

        this._isSubmitting = true;
        const paymentMethodSelect = document.getElementById('payment-method-select');
        const metodePembayaran = paymentMethodSelect ? paymentMethodSelect.value : 'Tunai';

        Modal.closeModal();

        const cartItems = this.cart.map(c => ({ menu_id: c.menu.id, jumlah: c.jumlah }));
        const pcKode = this._checkoutPcKode;

        try {
            const res = await window.API.menu.checkout(cartItems, pcKode, tunai, kembalian, metodePembayaran, this._checkoutRequestId);
            if (res.success) {
                this._checkoutRequestId = null;
                Toast.success(`Pembayaran berhasil! Kembalian: Rp ${kembalian.toLocaleString('id-ID')}`);
                this.cart = [];
                this.renderCart();
                await this.loadCatalog();

                if (res.data && res.data.length > 0) {
                    const items = res.data;
                    const totalQty = items.reduce((s, tm) => s + (tm.jumlah || 0), 0);
                    const totalTagihan = items.reduce((s, tm) => s + (tm.total_harga || 0), 0);
                    Modal.confirm("Transaksi berhasil. Cetak struk?", () => {
                        StrukPreview.currentData = {
                            no_nota: items[0].no_nota,
                            tanggal: items[0].tanggal,
                            pc_kode: items[0].pc_kode || "-",
                            tipe: "kantin",
                            nama_pelanggan: "Pelanggan POS",
                            rincian: items.map(tm => ({ keterangan: tm.menu_nama, durasi: tm.jumlah, harga: tm.total_harga })),
                            total_durasi: totalQty,
                            total_harga: totalTagihan,
                            kasir: items[0].kasir_nama,
                            tunai: tunai,
                            kembalian: kembalian
                        };
                        StrukPreview.printPreview();
                    });
                }
            } else {
                Toast.error(res.error || "Gagal memproses checkout");
            }
        } catch (error) {
            Toast.error(error && error.message ? error.message : "Gagal checkout: error koneksi");
        } finally {
            this._isSubmitting = false;
        }
    },
};
