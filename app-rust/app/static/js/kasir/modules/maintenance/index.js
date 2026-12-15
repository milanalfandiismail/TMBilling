// static/js/kasir/modules/maintenance/index.js

const Maintenance = {
    tickets: [],
    pcs: [],
    currentPage: 1,
    perPage: 5,
    totalPages: 1,

    resetState() {
        this.tickets = [];
        this.pcs = [];
        this.currentPage = 1;
        this.totalPages = 1;
        this.pcSelectContext = '';
    },

    async init() {
        await this.loadPCs();
        await this.load();
    },

    pcSelectContext: '',

    async loadPCs() {
        try {
            const res = await API.request('/api/v1/kasir/pc/');
            if (res && res.pc_list) {
                this.pcs = res.pc_list;
                this.renderPCSelectGrid();
            }
        } catch (err) {
            console.error('Gagal memuat list PC untuk Maintenance:', err);
        }
    },

    async openSelectPCModal(context) {
        this.pcSelectContext = context;
        const modal = document.getElementById('modal-select-pc');
        if (modal) {
            modal.classList.remove('hidden');
        }

        const allBtn = document.getElementById('btn-pc-select-all');
        if (context === 'input') {
            if (allBtn) allBtn.classList.add('hidden');
        } else {
            if (allBtn) allBtn.classList.remove('hidden');
        }

        const searchInput = document.getElementById('pc-select-search');
        if (searchInput) {
            searchInput.value = '';
        }

        const container = document.getElementById('pc-select-grid-container');
        if (!this.pcs || this.pcs.length === 0) {
            if (container) {
                container.innerHTML = '<div class="text-center py-8 text-neutral-500 text-xs">Memuat daftar unit PC...</div>';
            }
            await this.loadPCs();
        } else {
            this.renderPCSelectGrid();
        }

        this.filterPCSelectGrid();

        if (searchInput) {
            setTimeout(() => searchInput.focus(), 50);
        }
    },

    closeSelectPCModal() {
        document.getElementById('modal-select-pc')?.classList.add('hidden');
    },

    renderPCSelectGrid() {
        const container = document.getElementById('pc-select-grid-container');
        if (!container) return;

        if (!this.pcs || this.pcs.length === 0) {
            container.innerHTML = '<div class="text-center py-8 text-neutral-500 text-xs">Tidak ada unit PC terdaftar.</div>';
            return;
        }

        const grouped = {};
        const groupColors = {};
        const groupIds = {};
        this.pcs.forEach(pc => {
            const g = pc.grup || 'Reguler';
            if (!grouped[g]) {
                grouped[g] = [];
                groupIds[g] = Number(pc.grup_id || 0);
            }
            grouped[g].push(pc);
            if (pc.grup_warna) {
                groupColors[g] = pc.grup_warna;
            }
        });

        let html = '';
        Object.keys(grouped).sort((a, b) => (groupIds[a] || 0) - (groupIds[b] || 0)).forEach(gName => {
            const gColor = groupColors[gName] || '#888888';
            html += `
                <div class="pc-group-section" data-group="${Utils.escapeHtml(gName)}">
                    <div class="text-[10px] lg:max-xl:text-[10px] xl:text-xs uppercase font-bold tracking-wider mb-2 pb-1 border-b" style="color: ${Utils.escapeHtml(gColor)}; border-color: ${Utils.escapeHtml(gColor)}33;">${Utils.escapeHtml(gName)}</div>
                    <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                        ${grouped[gName].map(pc => `
                            <button type="button" 
                                class="pc-item-btn p-2 sm:p-2.5 bg-[#050505] border border-[#1c1c1c] rounded text-center hover:bg-neutral-100 hover:text-black hover:border-white transition-all text-xs font-bold flex flex-col items-center justify-center gap-1 group"
                                data-id="${pc.id}" 
                                data-kode="${Utils.escapeHtml(pc.kode)}"
                                data-nama="${Utils.escapeHtml(pc.nama || '')}"
                                 data-on-click="Maintenance.selectPCFromModal" data-on-click-args='${JSON.stringify([pc.id, pc.kode]).split("'").join("&#39;")}'>
                                <span class="font-mono text-neutral-200 group-hover:text-black font-bold text-xs lg:max-xl:text-xs xl:text-sm">${Utils.escapeHtml(pc.kode)}</span>
                                <span class="text-[9px] lg:max-xl:text-[9px] xl:text-[11px] text-neutral-500 group-hover:text-neutral-700 font-normal truncate max-w-full">${Utils.escapeHtml(pc.nama || '')}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    },

    filterPCSelectGrid() {
        const query = document.getElementById('pc-select-search')?.value.toLowerCase().trim() || '';
        const sections = document.querySelectorAll('.pc-group-section');
        let totalVisible = 0;

        sections.forEach(section => {
            let visibleCount = 0;
            const buttons = section.querySelectorAll('.pc-item-btn');
            buttons.forEach(btn => {
                const kode = (btn.getAttribute('data-kode') || '').toLowerCase();
                const nama = (btn.getAttribute('data-nama') || '').toLowerCase();
                if (!query || kode.includes(query) || nama.includes(query)) {
                    btn.classList.remove('hidden');
                    visibleCount++;
                } else {
                    btn.classList.add('hidden');
                }
            });

            if (visibleCount > 0) {
                section.classList.remove('hidden');
                totalVisible += visibleCount;
            } else {
                section.classList.add('hidden');
            }
        });

        let emptyMsg = document.getElementById('pc-select-empty-msg');
        if (totalVisible === 0 && sections.length > 0) {
            if (!emptyMsg) {
                const container = document.getElementById('pc-select-grid-container');
                emptyMsg = document.createElement('div');
                emptyMsg.id = 'pc-select-empty-msg';
                emptyMsg.className = 'text-center py-8 text-neutral-500 text-xs';
                emptyMsg.innerText = 'Tidak ada unit PC yang cocok dengan kata kunci.';
                container?.appendChild(emptyMsg);
            }
            emptyMsg.classList.remove('hidden');
        } else if (emptyMsg) {
            emptyMsg.classList.add('hidden');
        }
    },

    selectPCFromModal(pcId, pcKode) {
        if (this.pcSelectContext === 'filter') {
            const valInput = document.getElementById('maint-filter-pc-val');
            const labelSpan = document.getElementById('label-maint-filter-pc');
            if (valInput) valInput.value = pcId || '';
            if (labelSpan) labelSpan.innerText = pcKode || 'Semua PC';
            this.load();
        } else if (this.pcSelectContext === 'report') {
            const valInput = document.getElementById('maint-report-pc-val');
            const labelSpan = document.getElementById('label-maint-report-pc');
            if (valInput) valInput.value = pcId || '';
            if (labelSpan) labelSpan.innerText = pcKode || 'Semua PC';
            if (typeof LaporanMaintenance !== 'undefined') {
                LaporanMaintenance.loadReport();
            }
        } else if (this.pcSelectContext === 'input') {
            const valInput = document.getElementById('maint-input-pc-val');
            const labelSpan = document.getElementById('label-maint-input-pc');
            if (valInput) valInput.value = pcId || '';
            if (labelSpan) labelSpan.innerText = pcKode || '-- Pilih Unit PC --';
        }

        this.closeSelectPCModal();
    },

    _lastFingerprint: null,

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'maintenance') return;
        const modalCreate = document.getElementById('modal-tambah-tiket');
        const modalDetail = document.getElementById('modal-detail-tiket');
        const modalPC = document.getElementById('modal-select-pc');
        const isAppModalOpen = document.getElementById('app-modal') && !document.getElementById('app-modal').classList.contains('hidden');
        if ((modalCreate && !modalCreate.classList.contains('hidden')) ||
            (modalDetail && !modalDetail.classList.contains('hidden')) ||
            (modalPC && !modalPC.classList.contains('hidden')) ||
            isAppModalOpen) {
            return;
        }
        return this.load(true);
    },

    async load(isSilent = false) {
        const tbody = document.getElementById('maintenance-tickets-tbody');
        if (tbody && !isSilent && (!this.tickets || this.tickets.length === 0) && typeof Skeleton !== 'undefined') {
            tbody.innerHTML = Skeleton.tableRows(5, 5);
        }

        try {
            const status = document.getElementById('maint-filter-status')?.value || '';
            const pcId = document.getElementById('maint-filter-pc-val')?.value || '';
            
            let url = '/api/v1/kasir/maintenance/list?limit=100';
            if (status) url += `&status=${status}`;
            if (pcId) url += `&pc_id=${pcId}`;
            
            const res = await API.request(url);
            if (res && res.success) {
                const tickets = res.tickets || [];
                const newFingerprint = JSON.stringify({
                    status,
                    pcId,
                    tickets: tickets.map(t => ({ id: t.id, status: t.status, prioritas: t.prioritas, updated: t.updated_at }))
                });

                if (isSilent && this._lastFingerprint === newFingerprint) {
                    return; // Data tidak berubah
                }
                this._lastFingerprint = newFingerprint;

                this.tickets = tickets;
                this.totalPages = Math.ceil(this.tickets.length / this.perPage) || 1;
                if (!isSilent) {
                    this.currentPage = Math.max(1, Math.min(this.currentPage, this.totalPages));
                } else if (this.currentPage > this.totalPages) {
                    this.currentPage = this.totalPages;
                }
                this.renderTickets();
                this.updateStats();
            }
        } catch (err) {
            if (!isSilent) {
                Toast.error('Gagal mengambil data tiket perawatan.');
            }
        }
    },

    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.renderTickets();
        }
    },

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.renderTickets();
        }
    },

    renderPagination() {
        const container = document.getElementById('maint-pagination');
        const pageInfo = document.getElementById('maint-page-info');
        const prevBtn = document.getElementById('maint-prev-btn');
        const nextBtn = document.getElementById('maint-next-btn');
        if (!container || !pageInfo) return;

        const total = this.tickets ? this.tickets.length : 0;
        if (total === 0) {
            container.classList.add('hidden');
            return;
        }
        container.classList.remove('hidden');

        const start = (this.currentPage - 1) * this.perPage + 1;
        const end = Math.min(this.currentPage * this.perPage, total);
        pageInfo.innerText = `Menampilkan ${start} - ${end} dari ${total} tiket (Hal. ${this.currentPage} / ${this.totalPages})`;

        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = this.currentPage >= this.totalPages;
    },

    updateStats() {
        let baru = 0;
        let proses = 0;
        let selesai = 0;
        let nonaktif = 0;

        this.tickets.forEach(t => {
            if (t.status === 'BARU') baru++;
            else if (t.status === 'DIPROSES') proses++;
            else if (t.status === 'SELESAI') selesai++;
        });

        // Hitung PC nonaktif
        nonaktif = this.pcs.filter(pc => !pc.aktif).length;

        const statBaru = document.getElementById('stat-maint-baru');
        const statProses = document.getElementById('stat-maint-proses');
        const statSelesai = document.getElementById('stat-maint-selesai');
        const statNonaktif = document.getElementById('stat-maint-nonaktif');

        if (statBaru) statBaru.innerText = baru;
        if (statProses) statProses.innerText = proses;
        if (statSelesai) statSelesai.innerText = selesai;
        if (statNonaktif) statNonaktif.innerText = nonaktif;
    },

    renderTickets() {
        const tbody = document.getElementById('maintenance-tickets-tbody');
        if (!this.tickets || this.tickets.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="py-6 text-center text-neutral-500 text-xs lg:text-[10px] xl:text-[11px] 2xl:text-sm">Tidak ada tiket perbaikan yang aktif.</td>
                </tr>
            `;
            this.renderPagination();
            return;
        }

        const startIndex = (this.currentPage - 1) * this.perPage;
        const pageTickets = this.tickets.slice(startIndex, startIndex + this.perPage);

        tbody.innerHTML = pageTickets.map(t => {
            let prioritasClass = 'bg-neutral-800 text-neutral-400';
            if (t.prioritas === 'KRITIS') prioritasClass = 'bg-red-950/40 text-red-400 border border-red-900/30';
            else if (t.prioritas === 'TINGGI') prioritasClass = 'bg-amber-950/40 text-amber-400 border border-amber-900/30';
            else if (t.prioritas === 'SEDANG') prioritasClass = 'bg-blue-950/40 text-blue-400 border border-blue-900/30';

            let statusClass = 'bg-neutral-900 text-neutral-500';
            if (t.status === 'BARU') statusClass = 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/30';
            else if (t.status === 'DIPROSES') statusClass = 'bg-blue-950/40 text-blue-400 border border-blue-900/30';
            else if (t.status === 'SELESAI') statusClass = 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30';
            else if (t.status === 'DITOLAK') statusClass = 'bg-red-950/40 text-red-400 border border-red-900/30';

            let actionButtons = `
                <button  data-on-click="Maintenance.openDetailModal" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="p-1 sm:px-2 sm:py-0.5 bg-[#171717] border border-[#262626] text-neutral-300 rounded hover:bg-neutral-100 hover:text-black text-[9px] xl:text-[10px] font-bold transition-colors" title="Lihat Detail Lengkap"><span class="sm:hidden">🔍</span><span class="hidden sm:inline">Detail</span></button>
            `;
            const isAdmin = !(window.App && App.user && App.user.role === 'kasir');

            if (t.status === 'BARU') {
                actionButtons += `
                    <button  data-on-click="Maintenance.changeStatus" data-on-click-args='${JSON.stringify([t.id, "DIPROSES"]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-blue-600/20 border border-blue-600/30 text-blue-400 rounded hover:bg-blue-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Proses"><span class="sm:hidden">▶</span><span class="hidden sm:inline">Proses</span></button>
                    <button  data-on-click="Maintenance.openUpdateModal" data-on-click-args='${JSON.stringify([t.id, t.status]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-red-600/20 border border-red-600/30 text-red-400 rounded hover:bg-red-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Tolak"><span class="sm:hidden">✕</span><span class="hidden sm:inline">Tolak</span></button>
                `;
            } else if (t.status === 'DIPROSES') {
                actionButtons += `
                    <button  data-on-click="Maintenance.openUpdateModal" data-on-click-args='${JSON.stringify([t.id, t.status]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-emerald-600/20 border border-emerald-600/30 text-emerald-400 rounded hover:bg-emerald-600/30 text-[9px] xl:text-[10px] font-bold transition-colors" title="Selesaikan"><span class="sm:hidden">✓</span><span class="hidden sm:inline">Selesai</span></button>
                `;
            }

            if (isAdmin) {
                actionButtons += `
                    <button  data-on-click="Maintenance.deleteTicket" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' class="remote-hide-action p-1 sm:px-2 sm:py-0.5 bg-red-600/20 border border-red-600/30 text-red-400 rounded hover:bg-red-600 hover:text-white text-[9px] xl:text-[10px] font-bold transition-colors" title="Hapus"><span class="sm:hidden">🗑</span><span class="hidden sm:inline">Hapus</span></button>
                `;
            }

            return `
                <tr class="hover:bg-[#121212] transition-colors border-b border-[#1c1c1c] last:border-b-0">
                    <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle whitespace-nowrap">
                        <div class="flex flex-col">
                            <span class="font-mono font-bold text-neutral-100 text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${Utils.escapeHtml(t.pc_kode)}</span>
                            <div class="flex items-center gap-0.5 sm:gap-1 mt-0.5 whitespace-nowrap">
                                <span class="px-1 py-0.2 rounded text-[7.5px] sm:text-[8px] xl:text-[9px] font-bold ${prioritasClass}">${Utils.escapeHtml(t.prioritas)}</span>
                                <span class="px-1 py-0.2 rounded bg-neutral-800 text-neutral-400 font-bold uppercase text-[7.5px] sm:text-[8px] xl:text-[9px]">${Utils.escapeHtml(t.kategori)}</span>
                            </div>
                        </div>
                    </td>
                    <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle text-neutral-200 cursor-pointer group"  data-on-click="Maintenance.openDetailModal" data-on-click-args='${JSON.stringify([t.id]).split("'").join("&#39;")}' title="Klik untuk melihat detail masalah">
                        <div class="flex flex-col min-w-0 max-w-[55px] sm:max-w-[150px] md:max-w-[200px] xl:max-w-xs">
                            <div class="font-bold text-neutral-100 group-hover:text-white group-hover:underline transition-colors truncate text-[11px] sm:text-xs lg:text-[11px] xl:text-xs 2xl:text-sm">${Utils.escapeHtml(t.judul)}</div>
                            ${t.deskripsi ? `<div class="text-[8.5px] sm:text-[9px] xl:text-[10px] text-neutral-500 truncate mt-0.5">${Utils.escapeHtml(t.deskripsi)}</div>` : ''}
                        </div>
                    </td>
                    <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1 sm:px-2 xl:px-2.5 2xl:px-3 align-middle">
                        <div class="lg:hidden flex flex-col min-w-0">
                            <span class="px-1.5 py-0.5 rounded text-[8px] font-bold self-start ${statusClass}">${Utils.escapeHtml(t.status)}</span>
                            <span class="text-[9px] text-neutral-300 font-medium truncate mt-0.5">${Utils.escapeHtml(t.reporter)}</span>
                        </div>
                        <div class="hidden lg:flex flex-col min-w-0">
                            <span class="font-bold text-neutral-200 text-xs lg:text-[11px] xl:text-xs 2xl:text-sm truncate">${Utils.escapeHtml(t.reporter)}</span>
                            <span class="text-[9px] xl:text-[10px] text-neutral-500 font-mono mt-0.5 truncate">${Utils.escapeHtml(t.created_at)}</span>
                        </div>
                    </td>
                    <td class="hidden lg:table-cell py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-1.5 sm:px-2 xl:px-2.5 2xl:px-3 align-middle whitespace-nowrap">
                        <span class="px-1.5 py-0.5 rounded text-[8px] xl:text-[9px] font-bold ${statusClass}">${Utils.escapeHtml(t.status)}</span>
                    </td>
                    <td class="py-1 lg:py-0.5 xl:py-0.5 2xl:py-1.5 px-0.5 sm:px-2 xl:px-2.5 2xl:px-3 align-middle text-right whitespace-nowrap">
                        <div class="flex items-center justify-end gap-0.5 sm:gap-1 whitespace-nowrap">${actionButtons}</div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination();
    },

    openCreateModal() {
        document.getElementById('modal-create-ticket')?.classList.remove('hidden');
    },

    closeCreateModal() {
        document.getElementById('modal-create-ticket')?.classList.add('hidden');
        document.getElementById('form-create-ticket')?.reset();
        
        const valInput = document.getElementById('maint-input-pc-val');
        const labelSpan = document.getElementById('label-maint-input-pc');
        if (valInput) valInput.value = '';
        if (labelSpan) labelSpan.innerText = '-- Pilih Unit PC --';
    },

    async submitCreate(e) {
        e.preventDefault();
        try {
            const pcId = document.getElementById('maint-input-pc-val').value;
            const kategori = document.getElementById('maint-input-kategori').value;
            const prioritas = document.getElementById('maint-input-prioritas').value;
            const judul = document.getElementById('maint-input-judul').value.trim();
            const deskripsi = document.getElementById('maint-input-deskripsi').value.trim();

            if (!pcId) {
                Toast.error('Harap pilih unit PC.');
                return;
            }
            if (!judul || judul.length < 3 || judul.length > 150) {
                Toast.error('Judul kendala harus antara 3 sampai 150 karakter.');
                return;
            }
            if (deskripsi.length > 5000) {
                Toast.error('Deskripsi kendala maksimal 5000 karakter.');
                return;
            }

            const res = await API.request('/api/v1/kasir/maintenance/create', {
                method: 'POST',
                body: JSON.stringify({ pc_id: pcId, kategori, prioritas, judul, deskripsi })
            });

            if (res && res.success) {
                Toast.success('Laporan perbaikan berhasil dikirim.');
                this.closeCreateModal();
                await this.init();
            } else {
                Toast.error((res && res.error) || 'Gagal mengirim laporan perbaikan.');
            }
        } catch (err) {
            Toast.error(err.message || 'Gagal mengirim laporan perbaikan.');
        }
    },

    async changeStatus(ticketId, newStatus) {
        if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
            Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
            return;
        }
        try {
            const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus })
            });
            if (res && res.success) {
                Toast.success(`Status tiket perbaikan berhasil diubah.`);
                await this.init();
            }
        } catch (err) {
            Toast.error(err.message || 'Gagal merubah status tiket.');
        }
    },

    openUpdateModal(ticketId, currentStatus) {
        if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
            Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
            return;
        }
        document.getElementById('maint-update-id').value = ticketId;
        const ticket = this.tickets.find(t => t.id === ticketId);
        if (ticket) {
            const infoPC = document.getElementById('maint-update-info-pc');
            const infoKategori = document.getElementById('maint-update-info-kategori');
            const infoJudul = document.getElementById('maint-update-info-judul');
            const infoDeskripsi = document.getElementById('maint-update-info-deskripsi');
            if (infoPC) infoPC.innerText = ticket.pc_kode || 'PC';
            if (infoKategori) infoKategori.innerText = ticket.kategori || 'GENERAL';
            if (infoJudul) infoJudul.innerText = ticket.judul || '-';
            if (infoDeskripsi) infoDeskripsi.innerText = ticket.deskripsi || 'Tidak ada deskripsi tambahan.';
        }

        const statusSelect = document.getElementById('maint-update-status');
        
        if (currentStatus === 'BARU') {
            statusSelect.innerHTML = `
                <option value="DIPROSES">SEDANG DIPROSES</option>
                <option value="DITOLAK">DITOLAK / BATAL</option>
            `;
        } else if (currentStatus === 'DIPROSES') {
            statusSelect.innerHTML = `
                <option value="SELESAI">SELESAI (PC Auto-Aktif)</option>
                <option value="DITOLAK">DITOLAK / BATAL</option>
            `;
        }

        this.toggleResolutionFields();
        document.getElementById('modal-update-ticket')?.classList.remove('hidden');
    },

    closeUpdateModal() {
        document.getElementById('modal-update-ticket')?.classList.add('hidden');
        document.getElementById('form-update-ticket')?.reset();
    },

    toggleResolutionFields() {
        const status = document.getElementById('maint-update-status').value;
        const wrapper = document.getElementById('maint-resolution-wrapper');
        const label = document.getElementById('maint-label-resolusi');
        const biayaWrapper = document.getElementById('maint-biaya-wrapper');

        if (status === 'SELESAI') {
            wrapper.classList.remove('hidden');
            biayaWrapper.classList.remove('hidden');
            label.innerText = 'Catatan Resolusi / Tindakan Perbaikan *';
            document.getElementById('maint-update-resolusi').setAttribute('required', 'true');
        } else if (status === 'DITOLAK') {
            wrapper.classList.remove('hidden');
            biayaWrapper.classList.add('hidden');
            label.innerText = 'Alasan Penolakan / Pembatalan *';
            document.getElementById('maint-update-resolusi').setAttribute('required', 'true');
        } else {
            wrapper.classList.add('hidden');
            document.getElementById('maint-update-resolusi').removeAttribute('required');
        }
    },

    async submitUpdate(e) {
        e.preventDefault();
        try {
            const ticketId = document.getElementById('maint-update-id').value;
            const status = document.getElementById('maint-update-status').value;
            const resolusi = document.getElementById('maint-update-resolusi').value.trim();
            const rawBiaya = document.getElementById('maint-update-biaya').value;
            const biaya = Utils.parseRupiah(rawBiaya);

            if (status === 'SELESAI' && !resolusi) {
                Toast.error('Catatan perbaikan (resolusi) wajib diisi jika status Selesai.');
                return;
            }
            if (biaya < 0 || biaya > 100000000) {
                Toast.error('Biaya perbaikan harus antara Rp 0 sampai Rp 100.000.000.');
                return;
            }

            const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status, resolusi, biaya })
            });

            if (res && res.success) {
                Toast.success('Status perbaikan tiket berhasil di-update.');
                this.closeUpdateModal();
                await this.init();
            }
        } catch (err) {
            Toast.error(err.message || 'Gagal mengubah status perbaikan.');
        }
    },

    async openDetailModal(ticketId) {
        try {
            // Panggil API get status list dan cari yang sesuai
            const ticket = this.tickets.find(t => t.id === ticketId);
            if (!ticket) return;

            document.getElementById('maint-detail-pc').innerText = ticket.pc_kode;
            document.getElementById('maint-detail-kategori').innerText = ticket.kategori;
            document.getElementById('maint-detail-prioritas').innerText = ticket.prioritas;
            document.getElementById('maint-detail-reporter').innerText = ticket.reporter;
            document.getElementById('maint-detail-created').innerText = ticket.created_at;
            
            const elJudul = document.getElementById('maint-detail-judul');
            if (elJudul) elJudul.innerText = ticket.judul || '-';
            
            const elDeskripsi = document.getElementById('maint-detail-deskripsi');
            if (elDeskripsi) elDeskripsi.innerText = ticket.deskripsi || '-';
            
            const statusEl = document.getElementById('maint-detail-status');
            if (statusEl) {
                statusEl.innerText = ticket.status;
                statusEl.className = 'font-bold px-2 py-0.5 rounded text-[10px] xl:text-xs inline-block';
                if (ticket.status === 'SELESAI') statusEl.className += ' bg-emerald-950/80 text-emerald-400 border border-emerald-800/60';
                else if (ticket.status === 'DITOLAK') statusEl.className += ' bg-rose-950/80 text-rose-400 border border-rose-800/60';
                else if (ticket.status === 'DIPROSES') statusEl.className += ' bg-amber-950/80 text-amber-400 border border-amber-800/60';
                else statusEl.className += ' bg-cyan-950/80 text-cyan-400 border border-cyan-800/60';
            }

            const resolutionSection = document.getElementById('maint-detail-resolution-section');
            const pendingSection = document.getElementById('maint-detail-pending-section');
            if (ticket.status === 'SELESAI' || ticket.status === 'DITOLAK') {
                resolutionSection?.classList.remove('hidden');
                pendingSection?.classList.add('hidden');
                document.getElementById('maint-detail-resolved-by').innerText = ticket.resolved_by || 'Staff';
                document.getElementById('maint-detail-resolved-at').innerText = ticket.resolved_at || '-';
                document.getElementById('maint-detail-biaya').innerText = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(ticket.biaya || 0);
                document.getElementById('maint-detail-resolusi').innerText = ticket.resolusi || '-';
            } else {
                resolutionSection?.classList.add('hidden');
                pendingSection?.classList.remove('hidden');
            }

            document.getElementById('modal-detail-ticket')?.classList.remove('hidden');
        } catch (err) {
            Toast.error('Gagal menampilkan detail tiket.');
        }
    },

    closeDetailModal() {
        document.getElementById('modal-detail-ticket')?.classList.add('hidden');
    },

    async deleteTicket(ticketId) {
        if (window.BranchManager && BranchManager.activeBranchId && BranchManager.activeBranchId !== '0') {
            Toast.error('Akses Ditolak: Tiket perawatan bersifat read-only di cabang remote.');
            return;
        }
        if (!confirm('Apakah Anda yakin ingin menghapus tiket perawatan ini?')) return;
        try {
            const res = await API.request(`/api/v1/kasir/maintenance/${ticketId}`, {
                method: 'DELETE'
            });

            if (res && res.success) {
                Toast.success(res.message || 'Tiket perawatan berhasil dihapus.');
                await this.init();
            }
        } catch (err) {
            Toast.error(err.message || 'Gagal menghapus tiket perawatan.');
        }
    }
};
