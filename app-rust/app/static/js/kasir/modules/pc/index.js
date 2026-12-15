// app/static/js/kasir/modules/pc/index.js

const PC = {
    currentPage: 1,
    perPage: 6,
    searchQuery: '',
    currentGrupId: '',
    groups: [],
    _allPcs: [],
    _lastFingerprint: null,
    _hasResizeListener: false,
    arsipMode: false,

    toggleView(arsip) {
        this.arsipMode = arsip;
        document.getElementById('pc-table').classList.toggle('hidden', arsip);
        document.getElementById('pc-arsip-list').classList.toggle('hidden', !arsip);
        document.getElementById('pc-view-aktif').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_OFF : ArsipList.PILL_ON);
        document.getElementById('pc-view-arsip').className = ArsipList.PILL_BASE + (arsip ? ArsipList.PILL_ON : ArsipList.PILL_OFF);
        ArsipList.setGrup(arsip ? (this.currentGrupId || null) : null);
        if (arsip) {
            this._loadArsipGroups();
            ArsipList.onChanged(() => { this._loadArsipGroups(); this.load(true); });
            ArsipList.mount({
                res: 'pc',
                container: document.getElementById('pc-arsip-list')
            });
        } else {
            ArsipList.onChanged(null);
            this.currentGrupId = '';
            this.renderTabs();
            this.load(true);
        }
    },

    getAdaptivePerPage() {
        const width = window.innerWidth;
        if (width >= 1536) return 24; // 2xl (6 x 4)
        if (width >= 1280) return 18; // xl (6 x 3)
        if (width >= 768)  return 12; // md, lg (4 x 3)
        return 8;                     // < md (2 x 4)
    },

    _initResizeListener() {
        if (this._hasResizeListener) return;
        this._hasResizeListener = true;
        window.addEventListener('resize', Utils.debounce(() => {
            if (typeof App !== 'undefined' && App.currentTab !== 'pc') return;
            const newPerPage = this.getAdaptivePerPage();
            if (newPerPage !== this.perPage) {
                this.perPage = newPerPage;
                this.renderActiveGroup();
            }
        }, 200));
    },

    resetFilters() {
        this.currentPage = 1;
        this.searchQuery = '';
        const searchInput = document.getElementById('pc-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'pc') return;
        const modalPC = document.getElementById('modal-tambah-pc');
        const modalBatch = document.getElementById('modal-batch-pc');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalPC && !modalPC.classList.contains('hidden')) ||
            (modalBatch && !modalBatch.classList.contains('hidden')) ||
            isAppModalOpen) {
            return;
        }
        return this.load(true);
    },

    async load(isSilent = false) {
        this.perPage = this.getAdaptivePerPage();
        this._initResizeListener();

        const area = document.getElementById('pc-table');
        if (!area) return;
        if (!isSilent && (!this._allPcs || this._allPcs.length === 0) && typeof Skeleton !== 'undefined') {
            area.innerHTML = Skeleton.pcManagementGrid(this.getAdaptivePerPage());
        }

        const reqSeq = (this._loadSeq = (this._loadSeq || 0) + 1);
        try {
            const [grupResponse, data] = await Promise.all([
                API.grup.list(),
                API.pc.list({
                    q: this.searchQuery || ''
                })
            ]);
            if (reqSeq !== this._loadSeq) return;

            const pcs = data.pc_list || [];
            const rawGroups = grupResponse.grup || grupResponse.grup_list || [];
            const groups = [...rawGroups].sort((a, b) => Number(a.id) - Number(b.id));
            this.groups = groups;

            if (this.currentGrupId && !groups.some(g => Number(g.id) === Number(this.currentGrupId))) {
                this.currentGrupId = '';
            }

            const newFingerprint = JSON.stringify({
                q: this.searchQuery,
                grup: this.currentGrupId,
                groups: groups.map(g => ({ id: g.id, nama: g.nama })),
                pcs: pcs.map(p => ({ id: p.id, status: p.status, koneksi: p.status_koneksi, ip: p.ip_address, mode: p.is_admin_mode, grup_id: p.grup_id, aktif: p.aktif }))
            });

            if (isSilent && this._lastFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastFingerprint = newFingerprint;
            this._allPcs = pcs;

            const addSelect = document.getElementById('inp-pc-grup');
            if (addSelect && !isSilent) {
                addSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const modalAddSelect = document.getElementById('modal-pc-grup');
            if (modalAddSelect && !isSilent) {
                modalAddSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const batchSelect = document.getElementById('inp-batch-grup');
            if (batchSelect && !isSilent) {
                batchSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }
            const modalBatchSelect = document.getElementById('modal-batch-grup');
            if (modalBatchSelect && !isSilent) {
                modalBatchSelect.innerHTML = groups.map(g => `<option value="${Utils.escapeHtml(g.nama)}">${Utils.escapeHtml(g.nama.toUpperCase())}</option>`).join('');
            }

            this.renderTabs();
            this.renderActiveGroup();
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal memuat daftar PC');
            }
        }
    },

    async _loadArsipGroups() {
        if (!this.arsipMode) return;
        try {
            const grupData = await API.grup.list({ include_arsip: true });
            this._arsipGroups = (grupData.grup || grupData.grup_list || grupData || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this._arsipCounts = ArsipList.counts(await ArsipList.fetch('pc'));
            this.renderTabs();
            if (this.arsipMode && this.currentGrupId && !this._arsipCounts[String(this.currentGrupId)]) {
                this.currentGrupId = '';
                ArsipList.setGrup(null);
                this.renderTabs();
                ArsipList.mount({ res: 'pc', container: document.getElementById('pc-arsip-list') });
            }
        } catch (e) { /* daftar grup arsip opsional */ }
    },

    renderTabs() {
        const tabsContainer = document.getElementById('pc-group-tabs');
        if (!tabsContainer) return;

        if (!this.groups || this.groups.length === 0) {
            tabsContainer.innerHTML = '<span class="text-[11px] 2xl:text-xs text-neutral-500 py-1">Belum ada grup PC</span>';
            return;
        }

        const total = this.arsipMode
            ? Object.values(this._arsipCounts || {}).reduce((a, b) => a + b, 0)
            : (this._allPcs || []).length;
        const allTab = `
            <button type="button"  data-on-click="PC.selectGroup" data-on-click-args='${JSON.stringify([""]).split("'").join("&#39;")}'
                class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 ${!this.currentGrupId ? 'bg-[#161616] text-white border border-neutral-400 shadow-sm' : 'bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c]'}">
                <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full bg-neutral-500"></span>
                <span class="tracking-wide uppercase">SEMUA</span>
                <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono ${!this.currentGrupId ? 'bg-[#242424] text-neutral-200 font-bold' : 'bg-[#141414] text-neutral-500 font-semibold'}">${total} UNIT</span>
            </button>`;
        const source = (this.arsipMode ? (this._arsipGroups || this.groups) : this.groups || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
        const tabsHtml = allTab + source.map(g => {
            const count = this.arsipMode
                ? ((this._arsipCounts || {})[String(g.id)] || 0)
                : (this._allPcs || []).filter(p => Number(p.grup_id) === Number(g.id)).length;
            if (this.arsipMode && count === 0) return '';
            const isActive = Number(this.currentGrupId) === Number(g.id);
            const gColor = g.warna || '#3B82F6';

            if (isActive) {
                return `
                    <button type="button"  data-on-click="PC.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#161616] text-white border shadow-sm"
                        style="border-color: ${Utils.escapeHtml(gColor)};">
                        <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full" style="background-color: ${Utils.escapeHtml(gColor)};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#242424] text-neutral-200 font-bold">${count} UNIT</span>
                    </button>
                `;
            } else {
                return `
                    <button type="button"  data-on-click="PC.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c]">
                        <span class="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full opacity-60" style="background-color: ${Utils.escapeHtml(gColor)};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}${g.aktif === false ? ' · ARSIP' : ''}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#141414] text-neutral-500 font-semibold">${count} UNIT</span>
                    </button>
                `;
            }
        }).join('');

        tabsContainer.innerHTML = tabsHtml;
    },

    selectGroup(grupId) {
        this.currentGrupId = (grupId === '' || grupId === null || grupId === undefined) ? '' : Number(grupId);
        this.currentPage = 1;
        this.renderTabs();
        if (this.arsipMode) {
            ArsipList.setGrup(this.currentGrupId || null);
            ArsipList.mount({ res: 'pc', container: document.getElementById('pc-arsip-list') });
            return;
        }
        this.renderActiveGroup();
    },

    renderActiveGroup() {
        const activeGroup = (this.groups || []).find(g => Number(g.id) === Number(this.currentGrupId)) || null;
        const filteredPcs = this.currentGrupId
            ? (this._allPcs || []).filter(p => Number(p.grup_id) === Number(this.currentGrupId))
            : (this._allPcs || []);

        PCGrid.render(filteredPcs, {
            activeGroup: activeGroup,
            currentPage: this.currentPage,
            perPage: this.perPage
        });
    },

    doSearch() {
        const input = document.getElementById('pc-search-input');
        this.searchQuery = input ? input.value.trim() : '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !this.searchQuery);
        }
        this.currentPage = 1;
        this.load();
    },

    debouncedSearch: Utils.debounce(function() {
        PC.doSearch();
    }, 400),

    clearSearch() {
        const input = document.getElementById('pc-search-input');
        if (input) input.value = '';
        const clearBtn = document.getElementById('pc-search-clear');
        if (clearBtn) clearBtn.classList.add('hidden');
        this.searchQuery = '';
        this.currentPage = 1;
        this.load();
    },

    changePage(page) {
        if (page < 1) return;
        this.currentPage = page;
        this.renderActiveGroup();
    },

    updateAddPreview() {
        const prefixEl = document.getElementById('modal-pc-prefix');
        const numEl = document.getElementById('modal-pc-number');
        const prevEl = document.getElementById('modal-pc-preview');
        if (!prevEl) return;
        const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
        let num = (numEl?.value || '1').trim();
        if (num.length > 4) {
            num = num.slice(0, 4);
            if (numEl) numEl.value = num;
        }
        const kode = prefix ? `${prefix}-${num}` : num;
        prevEl.textContent = kode || '-';
    },

    updateBatchPreview() {
        const prefixEl = document.getElementById('modal-batch-prefix');
        const startEl = document.getElementById('modal-batch-start');
        const endEl = document.getElementById('modal-batch-end');
        const ipStartEl = document.getElementById('modal-batch-ip-start');
        const ipEndEl = document.getElementById('modal-batch-ip-end');
        const prevEl = document.getElementById('modal-batch-preview');
        if (!prevEl) return;

        const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
        let startVal = (startEl?.value || '').trim();
        let endVal = (endEl?.value || '').trim();
        if (startVal.length > 4) {
            startVal = startVal.slice(0, 4);
            if (startEl) startEl.value = startVal;
        }
        if (endVal.length > 4) {
            endVal = endVal.slice(0, 4);
            if (endEl) endEl.value = endVal;
        }
        const start = parseInt(startVal || '0');
        const end = parseInt(endVal || '0');

        if (isNaN(start) || isNaN(end) || start < 1 || end < 1) {
            prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-amber-400 bg-amber-950/40 px-3 py-1 rounded border border-amber-500/30 tracking-tight';
            prevEl.textContent = 'Nomor unit wajib diisi (1-9999)';
            return;
        }

        if (start > end) {
            prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-rose-400 bg-rose-950/40 px-3 py-1 rounded border border-rose-500/30 tracking-tight';
            prevEl.textContent = `Error: No Mulai (${start}) > No Akhir (${end})`;
            return;
        }

        const count = end - start + 1;
        const kStart = prefix ? `${prefix}-${start}` : `${start}`;
        const kEnd = prefix ? `${prefix}-${end}` : `${end}`;

        // Check IP Range count if filled
        const ipStart = (ipStartEl?.value || '').trim();
        const ipEnd = (ipEndEl?.value || '').trim();
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

        if (ipStart && ipEnd) {
            if (ipRegex.test(ipStart) && ipRegex.test(ipEnd)) {
                const ipToInt = (ip) => ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
                const ipStartInt = ipToInt(ipStart);
                const ipEndInt = ipToInt(ipEnd);
                if (ipStartInt > ipEndInt) {
                    prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-rose-400 bg-rose-950/40 px-3 py-1 rounded border border-rose-500/30 tracking-tight';
                    prevEl.textContent = `Error: IP Awal > IP Akhir`;
                    return;
                }
                const ipCount = ipEndInt - ipStartInt + 1;
                if (ipCount !== count) {
                    prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-amber-400 bg-amber-950/40 px-3 py-1 rounded border border-amber-500/30 tracking-tight';
                    prevEl.textContent = `${kStart} s/d ${kEnd} (${count} Unit) • IP ${ipCount} Slot`;
                    return;
                }
            }
        }

        prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-emerald-400 bg-emerald-950/40 px-3 py-1 rounded border border-emerald-500/30 tracking-tight';
        prevEl.textContent = `${kStart} s/d ${kEnd} (${count} Unit)`;
    },

    async add() {
        const prefixEl = document.getElementById('modal-pc-prefix');
        const numberEl = document.getElementById('modal-pc-number');
        let kode = '';

        if (prefixEl || numberEl) {
            const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
            let number = (numberEl?.value || '').trim();
            if (!number) return Toast.error('Nomor Unit wajib diisi');
            if (number.length > 4) return Toast.error('Nomor Unit maksimal 4 digit (1-9999)');
            if (isNaN(parseInt(number)) || parseInt(number) < 1 || parseInt(number) > 9999) return Toast.error('Nomor Unit harus angka antara 1 sampai 9999');
            kode = prefix ? `${prefix}-${number}` : number;
        } else {
            const kodeInput = document.getElementById('modal-pc-kode') || document.getElementById('inp-pc-kode');
            kode = (kodeInput?.value || '').trim().toUpperCase();
        }

        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const data = {
            kode: kode,
            nama: (get('modal-pc-nama', 'inp-pc-nama') || {}).value?.trim() || '',
            ip_address: (get('modal-pc-ip', 'inp-pc-ip') || {}).value?.trim() || '',
            mac_address: ((get('modal-pc-mac', 'inp-pc-mac') || {}).value?.trim() || '').toUpperCase(),
            grup: (get('modal-pc-grup', 'inp-pc-grup') || {}).value || ''
        };
        if (!data.kode) return Toast.error('Kode PC wajib diisi');
        if (data.kode.length > 11) return Toast.error('Kode PC maksimal 11 karakter');
        if (!/^[A-Za-z0-9\-_]+$/.test(data.kode)) return Toast.error('Kode PC hanya boleh huruf, angka, (-), dan (_)');
        if (data.ip_address && !Utils.isValidIP(data.ip_address)) return Toast.error('Format IP Address tidak valid (contoh: 192.168.1.10)');
        if (data.mac_address && !Utils.isValidMAC(data.mac_address)) return Toast.error('Format MAC Address tidak valid (contoh: AA:BB:CC:DD:EE:FF)');
        try {
            await API.pc.create(data);
            Toast.success(`PC ${data.kode} berhasil ditambahkan`);
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async edit(id) {
        try {
            const [pcResponse, grupResponse] = await Promise.all([
                API.pc.list(),
                API.grup.list()
            ]);
            const listPc = pcResponse.pc_list || [];
            const pc = listPc.find(p => p.id === id);
            if (!pc) return Toast.error('PC tidak ditemukan');
            const groups = (grupResponse.grup || []).slice().sort((a, b) => Number(a.id) - Number(b.id));
            this.showEditModal(pc, groups);
        } catch (err) {
            Toast.error('Gagal mengambil data');
        }
    },

    async doEdit(id) {
        const data = {
            kode: document.getElementById('edit-pc-kode').value.trim().toUpperCase(),
            nama: document.getElementById('edit-pc-nama').value.trim(),
            ip_address: document.getElementById('edit-pc-ip').value.trim(),
            mac_address: document.getElementById('edit-pc-mac').value.trim().toUpperCase(),
            grup: document.getElementById('edit-pc-grup').value
        };
        if (!data.kode) return Toast.error('Kode PC wajib diisi');
        if (data.kode.length > 11) return Toast.error('Kode PC maksimal 11 karakter');
        if (!/^[A-Za-z0-9\-_]+$/.test(data.kode)) return Toast.error('Kode PC hanya boleh huruf, angka, (-), dan (_)');
        if (data.ip_address && !Utils.isValidIP(data.ip_address)) return Toast.error('Format IP Address tidak valid (contoh: 192.168.1.10)');
        if (data.mac_address && !Utils.isValidMAC(data.mac_address)) return Toast.error('Format MAC Address tidak valid (contoh: AA:BB:CC:DD:EE:FF)');
        try {
            await API.pc.update(id, data);
            Toast.success('Data PC berhasil diperbarui');
            Modal.closeModal();
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    async delete(id, kode) {
        const message = `<div class="text-center"><p class="text-xs lg:text-base text-neutral-300 font-semibold mb-1">Hapus permanen PC <span class="font-mono font-bold text-neutral-100">${Utils.escapeHtml(kode || '')}</span>?</p><p class="text-[11px] lg:text-sm text-neutral-500">Unit ini dihapus bersih; riwayat sesi tetap ada tanpa referensi PC.</p></div>`;
        Modal.confirm(message, async () => {
            try {
                const res = await API.pc.delete(id, kode);
                Toast.success(res.message || 'PC berhasil dihapus');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal menghapus PC');
            }
        }, null, { requireCheck: 'Saya paham data ini dihapus permanen dan tidak bisa dikembalikan.' });
    },

    async archive(id) {
        const message = '<div class="text-center"><p class="text-xs lg:text-base text-neutral-300 font-semibold mb-1">Arsipkan PC ini?</p><p class="text-[11px] lg:text-sm text-neutral-500">PC disembunyikan dari daftar aktif, seluruh riwayat tetap utuh.</p></div>';
        Modal.confirm(message, async () => {
            try {
                const res = await API.pc.archive(id);
                Toast.success(res.message || 'PC diarsipkan');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal mengarsipkan PC');
            }
        });
    },

    async addBatch() {
        const get = (modalId, legacyId) => {
            const m = document.getElementById(modalId);
            if (m) return m;
            return document.getElementById(legacyId);
        };
        const rawPrefix = (get('modal-batch-prefix', 'inp-batch-prefix') || {}).value?.trim().toUpperCase() || 'PC';
        const cleanPrefix = rawPrefix.replace(/[-_]+$/, '');
        const data = {
            prefix: cleanPrefix,
            start_num: parseInt((get('modal-batch-start', 'inp-batch-start') || {}).value || '1'),
            end_num: parseInt((get('modal-batch-end', 'inp-batch-end') || {}).value || '10'),
            grup: (get('modal-batch-grup', 'inp-batch-grup') || {}).value || '',
            ip_start: (get('modal-batch-ip-start', 'inp-batch-ip-start') || {}).value?.trim() || '',
            ip_end: (get('modal-batch-ip-end', 'inp-batch-ip-end') || {}).value?.trim() || ''
        };
        if (data.prefix.length > 6) return Toast.error('Prefix Kode PC maksimal 6 karakter');
        if (data.prefix && !/^[A-Za-z0-9\-_]*$/.test(data.prefix)) return Toast.error('Prefix hanya boleh huruf, angka, (-), dan (_)');
        if (isNaN(data.start_num) || isNaN(data.end_num)) return Toast.error('Nomor urut tidak valid');
        if (data.start_num < 1 || data.end_num > 9999 || String(data.end_num).length > 4 || String(data.start_num).length > 4) {
            return Toast.error('Nomor unit harus antara 1 sampai 9999 (maks 4 digit)');
        }
        if (data.start_num > data.end_num) {
            return Toast.error(`Nomor awal (${data.start_num}) tidak boleh lebih besar dari nomor akhir (${data.end_num})`);
        }
        const maxExpectedKode = data.prefix ? `${data.prefix}-${data.end_num}` : `${data.end_num}`;
        if (maxExpectedKode.length > 11) return Toast.error('Kombinasi prefix dan nomor akhir melebihi 11 karakter');
        if (!data.ip_start || !data.ip_end) return Toast.error('IP Awal dan IP Akhir wajib diisi');

        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (!ipRegex.test(data.ip_start)) return Toast.error('Format IP Address Awal tidak valid (contoh: 192.168.1.101)');
        if (!ipRegex.test(data.ip_end)) return Toast.error('Format IP Address Akhir tidak valid (contoh: 192.168.1.110)');

        const ipToInt = (ip) => ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
        const ipStartInt = ipToInt(data.ip_start);
        const ipEndInt = ipToInt(data.ip_end);

        if (ipStartInt > ipEndInt) {
            return Toast.error(`IP Address Awal (${data.ip_start}) tidak boleh lebih besar dari IP Address Akhir (${data.ip_end})`);
        }

        const ipCount = ipEndInt - ipStartInt + 1;
        const pcCount = data.end_num - data.start_num + 1;
        if (ipCount !== pcCount) {
            return Toast.error(`Rentang IP (${ipCount} IP) tidak sama dengan jumlah unit PC (${pcCount} Unit). Sesuaikan IP Address Akhir!`);
        }

        try {
            const result = await API.pc.batch(data);
            
            if (result.added > 0) {
                Toast.success(`${result.added} PC baru berhasil terdaftar`);
                Modal.closeModal();
            }
            
            if (result.errors && result.errors.length > 0) {
                const errorList = result.errors.map(err => `• ${err}`).join('<br>');
                Toast.error(`<strong>Registrasi Batch Bermasalah:</strong><br>${errorList}`);
            }
            
            this.load();
        } catch (err) {
            Toast.error(err.message);
        }
    },

    clearForm() {
        ['inp-pc-kode', 'inp-pc-nama', 'inp-pc-ip', 'inp-pc-mac'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    },

    clearBatchForm() {
        const els = {
            'inp-batch-prefix': 'PC',
            'inp-batch-start': '1',
            'inp-batch-end': '10',
            'inp-batch-ip-start': '',
            'inp-batch-ip-end': ''
        };
        for (const [id, val] of Object.entries(els)) {
            const el = document.getElementById(id);
            if (el) el.value = val;
        }
    },

    switchAddMode(mode) {
        const btnSingle = document.getElementById('btn-pc-single');
        const btnBatch = document.getElementById('btn-pc-batch');
        const formSingle = document.getElementById('form-pc-single');
        const formBatch = document.getElementById('form-pc-batch');

        if (!btnSingle || !btnBatch || !formSingle || !formBatch) return;

        if (mode === 'single') {
            btnSingle.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold bg-neutral-100 text-black transition-all';
            btnBatch.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold text-neutral-400 hover:text-neutral-200 transition-all';
            formSingle.classList.remove('hidden');
            formBatch.classList.add('hidden');
        } else {
            btnSingle.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold text-neutral-400 hover:text-neutral-200 transition-all';
            btnBatch.className = 'px-3.5 py-1.5 rounded text-xs lg:text-base font-bold bg-neutral-100 text-black transition-all';
            formSingle.classList.add('hidden');
            formBatch.classList.remove('hidden');
        }
    }
};

Object.assign(PC, PCGrid);
Object.assign(PC, PCModal);
window.PC = PC;
