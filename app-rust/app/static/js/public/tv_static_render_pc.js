(function () {
    window.__TM_TVStaticRenderParts = window.__TM_TVStaticRenderParts || {};
    window.__TM_TVStaticRenderParts.pc = {
    // ==========================================
    // 🖥️ STATUS KOMPUTER (Independent Cycling & Harmonized Colors)
    // ==========================================
    handlePcCycling() {
        const pageBadge = document.getElementById('pc-page-badge');
        const isCyclingNeeded = this.pcPlaylist.length > 1;

        if (!isCyclingNeeded) {
            // Statis Total: Hentikan timer jika ada, sembunyikan badge paginasi
            if (this.pcTimer) {
                clearInterval(this.pcTimer);
                this.pcTimer = null;
            }
            if (pageBadge) pageBadge.classList.add('hidden');
            this.renderPcPage(0);
        } else {
            // Auto-Cycling: Tampilkan badge paginasi dan jalankan timer 8 detik jika belum jalan
            if (pageBadge) pageBadge.classList.remove('hidden');
            this.renderPcPage(this.currentPcIndex);

            if (!this.pcTimer) {
                this.pcTimer = setInterval(() => {
                    this.currentPcIndex = (this.currentPcIndex + 1) % this.pcPlaylist.length;
                    this.renderPcPage(this.currentPcIndex, true);
                }, 8000);
            }
        }
    },

    renderPcPage(pageIndex, withFade = false) {
        const container = document.getElementById('pc-groups-row');
        const headerTitle = document.getElementById('pc-header-title');
        const pageBadge = document.getElementById('pc-page-badge');
        if (!container) return;

        if (this.pcPlaylist.length === 0) {
            container.innerHTML = '<div class="flex items-center justify-center h-full text-neutral-500 py-12 text-sm font-semibold">Tidak ada unit PC terdaftar</div>';
            return;
        }

        const page = this.pcPlaylist[pageIndex] || this.pcPlaylist[0];
        const config = this.getBatchConfig();

        // Update header & badge
        if (headerTitle) {
            headerTitle.innerText = 'Status Komputer';
        }

        if (pageBadge) {
            if (page.totalPages > 1) {
                pageBadge.innerText = `${page.groupName.toUpperCase()} (${page.pageIndex}/${page.totalPages})`;
                pageBadge.style.color = page.groupColor || '#3b82f6';
                pageBadge.style.borderColor = `${page.groupColor || '#3b82f6'}40`;
                pageBadge.style.backgroundColor = `${page.groupColor || '#3b82f6'}15`;
                pageBadge.classList.remove('hidden');
            } else {
                pageBadge.classList.add('hidden');
            }
        }

        const renderHtml = () => {
            // Render kartu-kartu PC dengan warna status 100% selaras dengan /public livepc
            const pcCardsHtml = page.pcs.map(pc => {
                let cardClass = '';
                let statusPill = '';
                let durationText = '';

                const status = pc.status || 'offline';
                const isOnline = pc.status_koneksi === 'online';

                if (status === 'kosong') {
                    if (isOnline) {
                        // KOSONG (Hijau Emerald Glowing - Identik dengan /public livepc)
                        cardClass = 'bg-emerald-950/20 border-emerald-800/40 glow-green text-emerald-400';
                        statusPill = `<span class="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[9px] sm:text-[10px] font-black tracking-wider uppercase whitespace-nowrap">KOSONG</span>`;
                    } else {
                        // OFFLINE (Abu-abu Redup - Identik dengan /public livepc)
                        cardClass = 'bg-[#0d0d0d] border-neutral-900/90 text-neutral-600 opacity-60';
                        statusPill = `<span class="px-1 sm:px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-600 text-[9px] font-bold uppercase whitespace-nowrap">OFFLINE</span>`;
                    }
                } else if (status === 'terpakai') {
                    // TERPAKAI (Merah Rose Glowing - 100% SAMA DENGAN /public livepc)
                    cardClass = 'bg-rose-950/20 border-rose-500/30 glow-rose text-rose-300';

                    if (pc.sesi_detail && pc.sesi_detail.sisa_waktu_menit !== undefined) {
                        const mins = pc.sesi_detail.sisa_waktu_menit;
                        if (mins <= 0) {
                            durationText = 'Habis';
                        } else if (mins >= 1440) {
                            durationText = 'Bebas';
                        } else {
                            const h = Math.floor(mins / 60);
                            const m = mins % 60;
                            durationText = h > 0 ? `${h}j ${m}m` : `${m}m`;
                        }
                    } else {
                        durationText = 'Terpakai';
                    }

                    statusPill = `<span class="px-1.5 sm:px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-400 text-[9px] sm:text-[10px] font-bold uppercase tracking-tight whitespace-nowrap">${durationText}</span>`;
                } else if (status === 'admin') {
                    // ADMIN (Kuning Amber Glowing - Identik dengan /public livepc)
                    cardClass = 'bg-amber-950/20 border-amber-800/40 glow-yellow text-amber-300';
                    statusPill = `<span class="px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[9px] sm:text-[10px] font-black uppercase whitespace-nowrap">ADMIN</span>`;
                } else {
                    // OFFLINE
                    cardClass = 'bg-[#0d0d0d] border-neutral-900/90 text-neutral-600 opacity-60';
                    statusPill = `<span class="px-1 sm:px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-600 text-[9px] font-bold uppercase whitespace-nowrap">OFFLINE</span>`;
                }

                return `
                    <div class="h-11 min-h-[44px] border rounded-xl px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 transition-all shadow-sm ${cardClass}">
                        <span class="font-black text-xs sm:text-sm font-mono tracking-tight text-neutral-100 truncate min-w-0 flex-1">${tvEsc(pc.kode)}</span>
                        <div class="shrink-0">
                            ${statusPill}
                        </div>
                    </div>
                `;
            }).join('');

            // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
            container.innerHTML = `
                <div class="grid ${config.pcCols} gap-2.5 content-start overflow-hidden">
                    ${pcCardsHtml}
                </div>
            `;
        };

        if (withFade) {
            container.classList.add('opacity-0');
            setTimeout(() => {
                renderHtml();
                container.classList.remove('opacity-0');
            }, 150);
        } else {
            renderHtml();
        }
    }
    };
})();
