// app/static/js/kasir/modules/struk/struk_actions.js
// Submodul aksi struk (cetak, hapus, modal, pagination); dimuat sebelum index.js

Object.assign(window.__TM_StrukParts = window.__TM_StrukParts || {}, {
    printPreview() {
        StrukPreview.printPreview();
    },

    async cetak(sesiId) {
        if (!sesiId) { Toast.error("ID sesi tidak valid"); return; }
        this.selectedId = sesiId;
        this.updateActiveHistoryCard(sesiId);

        const isMobile = window.innerWidth < 768;
        const spinner = '<div class="flex justify-center py-6"><div class="w-6 h-6 border-2 border-[#1c1c1c] border-t-neutral-100 rounded-full animate-spin"></div></div>';

        const previewEl = document.getElementById('struk-preview');
        const mobilePreviewEl = document.getElementById('struk-preview-mobile');
        if (previewEl) previewEl.innerHTML = spinner;
        if (mobilePreviewEl) mobilePreviewEl.innerHTML = spinner;

        if (isMobile) {
            this.openMobileModal();
        }

        try {
            let data;
            if (this.currentSubTab === 'kantin') {
                data = await API.report.strukMenu(sesiId);
            } else {
                data = await API.request(`/api/v1/kasir/report/struk/${sesiId}`);
            }

            this.currentData = data;
            localStorage.setItem('lastStrukData', JSON.stringify(data));

            this.renderPreview(data, 'struk-preview');
            const printBtn = document.getElementById('btn-print-struk');
            if (printBtn) printBtn.classList.remove('hidden');

            if (isMobile) {
                this.renderPreview(data, 'struk-preview-mobile');
            }
        } catch (err) {
            Toast.error("Gagal mengambil data struk");
            const errHtml = '<p class="text-xs text-red-400 text-center py-6">Gagal memuat data</p>';
            if (previewEl) previewEl.innerHTML = errHtml;
            if (mobilePreviewEl) mobilePreviewEl.innerHTML = errHtml;
        }
    },

    openMobileModal() {
        const modal = document.getElementById('modal-struk-mobile');
        if (modal) modal.classList.remove('hidden');
    },

    closeMobileModal() {
        const modal = document.getElementById('modal-struk-mobile');
        if (modal) modal.classList.add('hidden');
    },

    async deleteReceipt(id, nota) {
        Modal.confirm(`<div class="text-center"><p class="text-xs lg:max-xl:text-xs xl:text-base text-neutral-400">Hapus struk <span class="text-red-400 font-bold font-mono">${nota}</span>?</p><p class="text-[10px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 mt-1">Data akan dihapus permanen.</p></div>`, async () => {
            try {
                await API.report.deleteTransaction(id);
                Toast.success("Struk berhasil dihapus");
                this.loadHistory();
            } catch (err) {
                Toast.error(err.message || "Gagal menghapus struk");
            }
        });
    },

    async deleteByDate() {
        const dateSelect = document.getElementById('struk-date-picker');
        const targetDate = dateSelect ? dateSelect.value : '';
        if (!targetDate) { Toast.error("Pilih tanggal"); return; }

        Modal.confirm(`<div class="text-center"><p class="text-xs lg:max-xl:text-xs xl:text-base text-neutral-400">Hapus semua transaksi tanggal <span class="text-red-400 font-bold font-mono">${targetDate}</span>?</p></div>`, async () => {
            try {
                await API.report.deleteByDate(targetDate);
                Toast.success(`Transaksi ${targetDate} dihapus`);
                this.loadDateOptions();
                this.loadHistory();
            } catch (err) {
                Toast.error(err.message || "Gagal menghapus");
            }
        });
    },

    async clearAllHistory() {
        Modal.confirm('<div class="text-center"><p class="text-xs lg:max-xl:text-xs xl:text-base text-neutral-400 font-bold uppercase tracking-wider">Hapus semua riwayat transaksi?</p><p class="text-[10px] lg:max-xl:text-[10px] xl:text-xs text-neutral-500 mt-1">Tindakan ini tidak dapat dibatalkan.</p></div>', async () => {
            try {
                await API.report.clearTransactions();
                Toast.success("Riwayat berhasil dikosongkan");
                await this.loadDateOptions();
                await this.loadHistory();
            } catch (err) {
                Toast.error(err.message || "Gagal");
            }
        });
    },

    async changePage(p) {
        if (p < 1) return;
        await this.loadHistory(this.currentDate, p);
    }
});
