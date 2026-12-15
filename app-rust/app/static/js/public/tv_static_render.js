const tvEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Object.defineProperties(TVStaticSignage.prototype, Object.getOwnPropertyDescriptors(class {
    renderPromoPage(pageIndex, withFade = false) {
        const container = document.getElementById('promo-groups-row');
        const headerTitle = document.getElementById('promo-header-title');
        const pageBadge = document.getElementById('promo-page-badge');
        if (!container) return;

        if (this.promoPlaylist.length === 0) {
            container.innerHTML = '<div class="flex items-center justify-center h-full text-neutral-500 py-8 text-xs font-medium">Tidak ada paket billing aktif</div>';
            return;
        }

        const page = this.promoPlaylist[pageIndex] || this.promoPlaylist[0];
        const config = this.getBatchConfig();

        // Update header & badge
        if (headerTitle) {
            headerTitle.innerText = `Paket ${page.groupName.toUpperCase()}`;
        }
        if (pageBadge) {
            if (page.totalPages > 1) {
                pageBadge.innerText = `Hal ${page.pageIndex}/${page.totalPages}`;
                pageBadge.style.color = page.groupColor;
                pageBadge.style.borderColor = `${page.groupColor}40`;
                pageBadge.style.backgroundColor = `${page.groupColor}15`;
                pageBadge.classList.remove('hidden');
            } else {
                pageBadge.classList.add('hidden');
            }
        }

        const renderHtml = () => {
            const isSingleCol = config.promoCols === 'grid-cols-1';
            const containerClass = isSingleCol 
                ? 'flex flex-col gap-2 content-start overflow-hidden' 
                : `grid ${config.promoCols} gap-2 content-start overflow-hidden`;

            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            container.innerHTML = `
                <div class="${containerClass}">
                    ${page.items.map(p => {
                        const priceFormatted = new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            maximumFractionDigits: 0
                        }).format(p.harga);

                        const hours = Math.floor(p.durasi_menit / 60);
                        const durationText = hours > 0 
                            ? (p.durasi_menit % 60 > 0 ? `${hours}j ${p.durasi_menit % 60}m` : `${hours} Jam`)
                            : `${p.durasi_menit} Menit`;

                        // Batasi nama paket maksimal 20 huruf agar selalu 1 baris rapi
                        const displayName = (p.nama && p.nama.length > 20) 
                            ? p.nama.substring(0, 20).trim() + '...' 
                            : (p.nama || '');

                        return `
                            <div class="h-14 bg-neutral-900/50 border border-neutral-800/80 rounded-xl px-3.5 py-2 flex items-center gap-2.5 shadow-sm transition-all hover:border-neutral-700">
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0" style="background-color: ${tvEsc(page.groupColor)}15; border: 1px solid ${tvEsc(page.groupColor)}35;">
                                    ⏱️
                                </div>
                                <div class="min-w-0 flex-1 flex flex-col justify-center pt-0.5">
                                    <h4 class="text-xs sm:text-sm font-black text-neutral-100 leading-snug truncate" title="${tvEsc(p.nama)}">${tvEsc(displayName)}</h4>
                                    <div class="flex items-center justify-between gap-2 mt-1">
                                        <span class="text-[10px] text-neutral-400 leading-none font-semibold uppercase tracking-wider whitespace-nowrap">${durationText}</span>
                                        <span class="text-xs sm:text-sm font-black mono text-emerald-400 leading-none whitespace-nowrap shrink-0">${priceFormatted}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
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
    }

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

    // ==========================================
    // 🍔 KANTIN & F&B (Independent Cycling)
    // ==========================================
    handleKantinCycling() {
        const pageBadge = document.getElementById('kantin-page-badge');
        const isCyclingNeeded = this.kantinPlaylist.length > 1;

        if (!isCyclingNeeded) {
            // Statis Total: Hentikan timer jika ada, sembunyikan badge paginasi
            if (this.kantinTimer) {
                clearInterval(this.kantinTimer);
                this.kantinTimer = null;
            }
            if (pageBadge) pageBadge.classList.add('hidden');
            this.renderKantinPage(0);
        } else {
            // Auto-Cycling: Tampilkan badge paginasi dan jalankan timer 7 detik jika belum jalan
            if (pageBadge) pageBadge.classList.remove('hidden');
            this.renderKantinPage(this.currentKantinIndex);

            if (!this.kantinTimer) {
                this.kantinTimer = setInterval(() => {
                    this.currentKantinIndex = (this.currentKantinIndex + 1) % this.kantinPlaylist.length;
                    this.renderKantinPage(this.currentKantinIndex, true);
                }, 7000);
            }
        }
    }

    renderKantinPage(pageIndex, withFade = false) {
        const container = document.getElementById('kantin-menu-list');
        const pageBadge = document.getElementById('kantin-page-badge');
        if (!container) return;

        if (this.kantinPlaylist.length === 0) {
            container.innerHTML = '<div class="flex items-center justify-center h-full text-neutral-500 py-8 text-xs font-medium">Menu kantin belum tersedia</div>';
            return;
        }

        const page = this.kantinPlaylist[pageIndex] || this.kantinPlaylist[0];
        const config = this.getBatchConfig();

        const headerTitle = document.getElementById('kantin-header-title');
        if (headerTitle) {
            headerTitle.innerText = 'Kantin & F&B';
        }

        if (pageBadge) {
            if (page.totalPages > 1) {
                pageBadge.innerText = `Hal ${page.pageIndex}/${page.totalPages}`;
                pageBadge.classList.remove('hidden');
            } else {
                pageBadge.classList.add('hidden');
            }
        }

        const renderHtml = () => {
            const isSingleCol = config.kantinCols === 'grid-cols-1';
            const containerClass = isSingleCol 
                ? 'flex flex-col gap-2 content-start overflow-hidden' 
                : `grid ${config.kantinCols} gap-2 content-start overflow-hidden`;

            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            container.innerHTML = `
                <div class="${containerClass}">
                    ${page.items.map(item => {
                        const priceFormatted = new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            maximumFractionDigits: 0
                        }).format(item.harga);

                        const isOutOfStock = item.stok === 0;
                        const stockText = item.stok < 0 ? 'Ready' : (isOutOfStock ? 'Habis' : `Stok ${item.stok}`);
                        const stockClass = isOutOfStock ? 'text-rose-400 font-bold' : 'text-neutral-400';

                        // Batasi nama menu maksimal 20 huruf agar selalu 1 baris rapi
                        const displayName = (item.nama && item.nama.length > 20) 
                            ? item.nama.substring(0, 20).trim() + '...' 
                            : (item.nama || '');

                        return `
                            <div class="h-14 bg-neutral-900/50 border border-neutral-800/80 rounded-xl px-3.5 py-2 flex items-center gap-2.5 shadow-sm transition-all hover:border-neutral-700">
                                ${item.gambar_path ? `
                                    <img src="${tvEsc(item.gambar_path)}" class="w-8 h-8 rounded-lg object-cover border border-neutral-800 shrink-0" data-on-error="sembunyikanGambar" data-on-error-el>
                                ` : `
                                    <div class="w-8 h-8 rounded-lg bg-neutral-800/80 flex items-center justify-center text-sm shrink-0">🍔</div>
                                `}
                                <div class="min-w-0 flex-1 flex flex-col justify-center pt-0.5">
                                    <h4 class="text-xs sm:text-sm font-black text-neutral-100 leading-snug truncate" title="${tvEsc(item.nama)}">${tvEsc(displayName)}</h4>
                                    <div class="flex items-center justify-between gap-2 mt-1">
                                        <span class="text-[10px] ${stockClass} leading-none font-semibold whitespace-nowrap">${stockText}</span>
                                        <span class="text-xs sm:text-sm font-black text-amber-300 mono leading-none whitespace-nowrap shrink-0">${priceFormatted}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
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

    getInitials(name) {
        if (!name) return 'TM';
        const words = name.trim().split(/\s+/);
        if (words.length >= 2) {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }

}.prototype));

document.addEventListener('DOMContentLoaded', () => {
    window.tvStaticSignage = new TVStaticSignage();
});