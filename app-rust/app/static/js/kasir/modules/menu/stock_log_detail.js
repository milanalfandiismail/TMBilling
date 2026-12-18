/**
 * @file stock_log_detail.js
 * @description Modal detail, pagination, filter event, dan helper escape log stok.
 */

window.__TMStockLogDetail = {
    openDetailModal(logId, index) {
        let log = null;
        if (logId && this.currentLogs && this.currentLogs.length > 0) {
            log = this.currentLogs.find(item => String(item.id) === String(logId));
        }
        if (!log && typeof index === 'number' && this.currentLogs && this.currentLogs[index]) {
            log = this.currentLogs[index];
        }
        if (!log) {
            if (window.Toast) Toast.error('Data mutasi tidak ditemukan');
            return;
        }

        const elMenu = document.getElementById('stock-log-detail-menu');
        const elJumlah = document.getElementById('stock-log-detail-jumlah');
        const elStokSebelum = document.getElementById('stock-log-detail-stok-sebelum');
        const elStokSesudah = document.getElementById('stock-log-detail-stok-sesudah');
        const elOperator = document.getElementById('stock-log-detail-operator');
        const elWaktu = document.getElementById('stock-log-detail-waktu');
        const elCatatan = document.getElementById('stock-log-detail-catatan');

        const qtyPlus = Number(log.jumlah_masuk) || 0;
        const stokLama = Number(log.stok_sebelum) || 0;
        const stokBaru = Number(log.stok_sesudah) || 0;

        if (elMenu) elMenu.innerText = log.menu_nama || '-';
        if (elJumlah) elJumlah.innerText = `+${qtyPlus.toLocaleString('id-ID')}`;
        if (elStokSebelum) elStokSebelum.innerText = stokLama.toLocaleString('id-ID');
        if (elStokSesudah) elStokSesudah.innerText = stokBaru.toLocaleString('id-ID');
        if (elOperator) {
            elOperator.innerHTML = `
                <svg class="w-3.5 h-3.5 text-neutral-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
                <span>${this.escapeHtml(log.operator || 'system')}</span>
            `;
        }
        if (elWaktu) elWaktu.innerText = log.created_at || '-';
        if (elCatatan) {
            if (log.catatan && log.catatan !== '-') {
                elCatatan.innerHTML = this.escapeHtml(log.catatan);
                elCatatan.classList.remove('italic', 'text-neutral-500');
                elCatatan.classList.add('text-neutral-200');
            } else {
                elCatatan.innerHTML = '<span class="italic text-neutral-500">Tidak ada catatan untuk mutasi ini.</span>';
            }
        }

        const modal = document.getElementById('modal-stock-log-detail');
        if (modal) {
            modal.classList.remove('hidden');
        }
    },

    closeDetailModal() {
        const modal = document.getElementById('modal-stock-log-detail');
        if (modal) {
            modal.classList.add('hidden');
        }
    },

    renderPagination(pagination) {
        const pageInfo = document.getElementById('stock-log-page-info');
        const prevBtn = document.getElementById('stock-log-prev-btn');
        const nextBtn = document.getElementById('stock-log-next-btn');

        if (!pagination) return;

        const total = pagination.total || 0;
        const page = pagination.page || 1;
        const pages = pagination.pages || 1;

        if (pageInfo) {
            pageInfo.innerText = `Halaman ${page} dari ${pages || 1} (${total} total mutasi)`;
        }

        if (prevBtn) {
            prevBtn.disabled = !pagination.has_prev;
        }
        if (nextBtn) {
            nextBtn.disabled = !pagination.has_next;
        }
    },

    onSearchInput() {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.currentPage = 1;
            this.fetchLogs();
        }, 300);
    },

    filter() {
        this.currentPage = 1;
        this.fetchLogs();
    },

    resetFilter() {
        const searchInput = document.getElementById('stock-log-filter-search');
        const dateInput = document.getElementById('stock-log-filter-date');
        const operatorInput = document.getElementById('stock-log-filter-operator');

        if (searchInput) searchInput.value = '';
        if (dateInput) dateInput.value = '';
        if (operatorInput) operatorInput.value = '';

        this.currentPage = 1;
        this.fetchLogs();
    },

    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.fetchLogs();
        }
    },

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.fetchLogs();
        }
    },

    escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
};
