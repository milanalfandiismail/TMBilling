// app/static/js/kasir/modules/struk/struk_history.js
// Submodul pencarian, filter, dan riwayat transaksi Struk; dimuat sebelum index.js

Object.assign(window.__TM_StrukParts = window.__TM_StrukParts || {}, {
    handleSearch(val) {
        this.searchQuery = (val || '').trim();
        const clearBtn = document.getElementById('struk-search-clear');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }

        if (this.searchDebounceTimer) {
            clearTimeout(this.searchDebounceTimer);
        }
        this.searchDebounceTimer = setTimeout(() => {
            this.loadHistory(this.currentDate, 1);
        }, 250);
    },

    clearSearch() {
        const searchInput = document.getElementById('struk-search');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('struk-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.loadHistory(this.currentDate, 1);
    },

    handleDateChange(val) {
        this.currentDate = val || '';
        this.loadHistory(this.currentDate, 1);
    },

    updateActiveHistoryCard(activeId) {
        if (!activeId) return;
        const cards = document.querySelectorAll('.struk-history-card');
        cards.forEach(card => {
            const cardId = card.getAttribute('data-history-id');
            if (String(cardId) === String(activeId)) {
                card.classList.add('border-neutral-400', 'bg-[#141414]', 'ring-1', 'ring-neutral-400/40');
                card.classList.remove('bg-[#050505]', 'border-[#1c1c1c]');
            } else {
                card.classList.remove('border-neutral-400', 'bg-[#141414]', 'ring-1', 'ring-neutral-400/40');
                card.classList.add('bg-[#050505]', 'border-[#1c1c1c]');
            }
        });
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'struk') return;
        return this.loadHistory(this.currentDate, this.currentPage, true);
    },

    async loadHistory(selectedDate = null, page = 1, isSilent = false) {
        try {
            const container = document.getElementById('struk-history-list');
            if (!container) return;

            const dateSelect = document.getElementById('struk-date-picker');
            let targetDate = selectedDate !== null ? selectedDate : (dateSelect ? dateSelect.value : '');

            this.currentDate = targetDate || '';
            this.currentPage = page;
            this.perPage = this.perPage || this.getAdaptivePerPage();

            if (!isSilent && (!this.currentData && !document.querySelector('.struk-history-card')) && typeof Skeleton !== 'undefined') {
                container.innerHTML = Skeleton.strukList(this.perPage);
            }

            const apiFn = this.currentSubTab === 'kantin' ? window.API.report.kantinByTanggal : window.API.report.byTanggal;
            const res = await apiFn(this.currentDate, '', page, this.perPage, '', this.searchQuery || '');
            let listData = [];
            if (this.currentSubTab === 'billing') {
                listData = res.history_struk || [];
            } else {
                listData = res.history_menu || [];
            }

            const newFingerprint = JSON.stringify({ tab: this.currentSubTab, date: this.currentDate, page: this.currentPage, perPage: this.perPage, items: listData.map(x => x.no_nota || x.id) });
            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;

            if (!listData || listData.length === 0) {
                container.innerHTML = `
                    <div class="py-8 px-4 text-center bg-[#050505] border border-dashed border-[#1c1c1c] rounded">
                        <p class="text-xs text-neutral-500 font-medium">Tidak ada transaksi</p>
                    </div>`;
                const pagContainer = document.getElementById('struk-pagination');
                if (pagContainer) pagContainer.innerHTML = '';
                return;
            }

            let html = listData.map(item => {
                const noNota = item.no_nota || String(item.id);
                const totalBayar = item.total_harga || item.total_bayar || item.jumlah || 0;
                const nama = Struk.currentSubTab === 'kantin' ? 'Pelanggan POS' : (item.nama_pelanggan || 'Guest');
                const waktu = item.waktu || '';
                const clickId = Struk.currentSubTab === 'kantin' ? item.id : noNota;
                const isSelected = Struk.selectedId && (String(Struk.selectedId) === String(clickId) || String(Struk.selectedId) === String(noNota));
                const activeBorder = isSelected 
                    ? 'border-neutral-400 bg-[#141414] ring-1 ring-neutral-400/40' 
                    : 'bg-[#050505] border-[#1c1c1c] hover:border-neutral-500 hover:bg-[#0f0f0f]';

                return `
                    <div  data-on-click="Struk.cetak" data-on-click-args='${JSON.stringify([clickId]).split("'").join("&#39;")}' data-history-id="${clickId}" class="struk-history-card border rounded p-2 sm:p-2.5 cursor-pointer transition-all mb-1.5 ${activeBorder}">
                        <div class="flex items-center justify-between gap-2">
                            <div class="min-w-0 flex-1">
                                <div class="text-xs font-bold text-neutral-200 truncate">${nama}</div>
                                <div class="text-[9px] sm:text-[10px] text-neutral-500 font-mono mt-0.5">${waktu}</div>
                            </div>
                            <div class="text-right shrink-0 font-mono">
                                <div class="text-xs font-bold text-neutral-100">${window.Utils ? window.Utils.formatRupiah(totalBayar) : totalBayar}</div>
                                <div class="text-[9px] sm:text-[10px] text-neutral-500 mt-0.5">${noNota}</div>
                            </div>
                        </div>
                    </div>`;
            }).join('');

            container.innerHTML = html;

            const pagContainer = document.getElementById('struk-pagination');
            if (pagContainer) {
                if (res.pages > 1) {
                    // xss-reviewed: hanya angka dan kelas CSS dari state internal
                    pagContainer.innerHTML = `
                        <div class="flex items-center justify-between py-1.5 px-2.5 bg-[#050505] border border-[#1c1c1c] rounded">
                            <button  data-on-click="Struk.changePage" data-on-click-args='${JSON.stringify([res.page - 1]).split("'").join("&#39;")}' class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-neutral-100 hover:text-black text-neutral-300 text-xs font-bold rounded transition-colors ${!res.has_prev ? 'opacity-30 cursor-not-allowed' : ''}" ${!res.has_prev ? 'disabled' : ''}>&larr;</button>
                            <span class="text-xs font-bold text-neutral-400 font-mono">${res.page} / ${res.pages}</span>
                            <button  data-on-click="Struk.changePage" data-on-click-args='${JSON.stringify([res.page + 1]).split("'").join("&#39;")}' class="px-2.5 py-1 bg-[#171717] border border-[#262626] hover:bg-neutral-100 hover:text-black text-neutral-300 text-xs font-bold rounded transition-colors ${!res.has_next ? 'opacity-30 cursor-not-allowed' : ''}" ${!res.has_next ? 'disabled' : ''}>&rarr;</button>
                        </div>`;
                } else {
                    pagContainer.innerHTML = '';
                }
            }

        } catch (err) {
            if (!isSilent) {
                const container = document.getElementById('struk-history-list');
                if (container) container.innerHTML = '<p class="text-xs text-red-400 text-center py-4">Gagal memuat riwayat</p>';
            }
        }
    }

});
