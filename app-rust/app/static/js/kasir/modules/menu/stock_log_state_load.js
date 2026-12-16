/**
 * @file stock_log.js (modules/menu/stock_log.js)
 * @description Modul antarmuka riwayat / log mutasi stok F&B (Restock Audit Log).
 */

window.__TMStockLogState = {
    currentPage: 1,
    perPage: 15,
    searchTimer: null,
    totalPages: 1,
    totalRecords: 0,
    operators: [],
    currentLogs: [],

    _lastFingerprint: null,

    async load(isSilent = false) {
        await this.fetchLogs(isSilent);
    },

    refreshLive() {
        if (typeof App !== 'undefined' && !['menu', 'menu_stock_log'].includes(App.currentTab)) return;
        if (typeof App !== 'undefined' && App.currentTab === 'menu_stock_log') {
            return this.fetchLogs(true);
        }
        const subTab = document.getElementById('menu-tab-stock-log');
        if (subTab && subTab.classList.contains('hidden')) return;
        return this.fetchLogs(true);
    },

    async fetchLogs(isSilent = false) {
        const tbody = document.getElementById('stock-log-table-body');
        if (!tbody) return;

        if (!isSilent && (!this.totalRecords || this.totalRecords === 0) && typeof Skeleton !== 'undefined') {
            tbody.innerHTML = Skeleton.tableRows(6, 7);
        }

        try {
            const searchInput = document.getElementById('stock-log-filter-search');
            const dateInput = document.getElementById('stock-log-filter-date');
            const operatorInput = document.getElementById('stock-log-filter-operator');

            const params = {
                search: searchInput ? searchInput.value.trim() : '',
                tanggal: dateInput ? dateInput.value : '',
                operator: operatorInput ? operatorInput.value : '',
                page: this.currentPage,
                per_page: this.perPage
            };

            const res = await API.menu.stockLogs(params);
            if (!res || !res.success) {
                throw new Error(res?.error || 'Gagal memuat log stok menu');
            }

            const items = res.data || [];
            this.currentLogs = items;
            const newFingerprint = JSON.stringify({ items, total: res.pagination?.total });
            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;

            this.totalPages = res.pagination ? res.pagination.pages : 1;
            this.totalRecords = res.pagination ? res.pagination.total : items.length;
            this.currentPage = res.pagination ? res.pagination.page : 1;

            if (res.operators && Array.isArray(res.operators)) {
                this.updateOperatorDropdown(res.operators, params.operator);
            }
            if (res.dates && Array.isArray(res.dates)) {
                this.updateDateDropdown(res.dates, params.tanggal);
            }

            this.renderTable(items);
            this.renderPagination(res.pagination);
        } catch (err) {
            if (!isSilent) {
                console.error('[MenuStockLog] Error fetchLogs:', err);
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="py-10 text-center text-rose-400 font-medium text-xs lg:max-xl:text-xs xl:text-sm">
                            ⚠️ Terjadi kesalahan saat memuat data: ${this.escapeHtml(err.message || 'Error')}
                        </td>
                    </tr>
                `;
                if (window.Toast) {
                    Toast.error(err.message || 'Gagal mengambil data log stok');
                }
            }
        }
    },
};
