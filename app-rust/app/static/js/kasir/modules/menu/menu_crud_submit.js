// menu_crud_submit.js
window.__TM_MenuCrudSubmit = {
    async submitForm(event) {
        event.preventDefault();

        const menuId = document.getElementById("menu-id-input").value;
        const nama = document.getElementById("menu-nama-input").value.trim();
        const hargaRaw = document.getElementById("menu-harga-input").value;
        const harga = hargaRaw.replace(/\./g, '');
        const saveBtn = document.getElementById("menu-btn-save");

        // Checkbox unlimited
        const cb = document.getElementById("menu-stok-unlimited");
        const stok = (cb && cb.checked) ? "-1" : (document.getElementById("menu-stok-input").value || "0");

        if (!nama) {
            Toast.error("Nama menu tidak boleh kosong!");
            return;
        }
        if (nama.length < 2 || nama.length > 100) {
            Toast.error("Nama menu harus 2 - 100 karakter!");
            return;
        }
        if (!harga || isNaN(Number(harga)) || Number(harga) < 0 || Number(harga) > 1000000000) {
            Toast.error("Harga harus antara Rp0 - Rp1.000.000.000!");
            return;
        }
        if (stok !== "-1" && (isNaN(Number(stok)) || Number(stok) < 0 || Number(stok) > 1000000)) {
            Toast.error("Stok harus antara 0 - 1.000.000!");
            return;
        }

        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="animate-spin inline-block mr-1">↻</span> Menyimpan...';
        }

        try {
            const formData = new FormData();
            formData.append("nama", nama);
            formData.append("harga", harga);
            formData.append("stok", stok);

            // Handle Cropped Image Blob or Hapus Gambar
            if (this.cropperState.isImageModified && this.cropperState.image) {
                const blob = await this.getCroppedBlob();
                if (blob) {
                    formData.append("gambar", blob, "menu_cover.jpg");
                }
            } else if (this.cropperState.isImageModified && !this.cropperState.image) {
                formData.append("hapus_gambar", "true");
            }

            let res;
            if (menuId) {
                res = await window.API.menu.update(menuId, formData);
            } else {
                res = await window.API.menu.create(formData);
            }

            if (res.success) {
                Toast.success(res.message || "Menu berhasil disimpan");
                this.closeModal();
                await this.loadCatalog();
            } else {
                Toast.error(res.error || "Gagal menyimpan menu");
            }
        } catch (error) {
            console.error('[MenuModule] Error submitForm:', error);
            Toast.error("Gagal menyimpan menu: " + (error.message || "terjadi kesalahan"));
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = "Simpan";
            }
        }
    },

    deleteItem(menuId, nama, event) {
        event?.stopPropagation(); // Mencegah klik di card
        if (window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses terbatas hanya untuk Administrator");
            return;
        }
        Modal.confirm(`Arsipkan menu '${nama}' dari katalog aktif? Menu dipindahkan ke tampilan arsip dan bisa dipulihkan kapan saja.`, async () => {
            try {
                const res = await window.API.menu.delete(menuId);
                if (res.success) {
                    Toast.success(res.message || `Menu '${nama}' berhasil dipindahkan ke arsip`);
                    await this.loadCatalog();
                    // Hapus dari keranjang jika ada
                    this.removeFromCart(menuId);
                } else {
                    Toast.error(res.error || "Gagal mengarsipkan menu");
                }
            } catch (error) {
                Toast.error("Gagal mengarsipkan menu: error koneksi");
            }
        });
    },

    hardDeleteItem(menuId, nama, event) {
        event?.stopPropagation();
        if (window.App && App.user && App.user.role === 'kasir') {
            Toast.error("Akses terbatas hanya untuk Administrator");
            return;
        }
        Modal.confirm(`Hapus permanen menu '${nama}' beserta seluruh transaksi penjualannya? Data historis menu ini akan hilang total.`,
            async () => {
                try {
                    const res = await window.API.menu.deletePermanent(menuId);
                    if (res.success) {
                        Toast.success(res.message || "Menu dihapus permanen");
                        await this.loadCatalog();
                        this.removeFromCart(menuId);
                    } else {
                        Toast.error(res.error || "Gagal menghapus permanen");
                    }
                } catch (error) {
                    Toast.error("Gagal menghapus permanen: error koneksi");
                }
            },
            null,
            { requireCheck: "Saya paham data ini dihapus permanen dan tidak bisa dikembalikan." });
    },
};
