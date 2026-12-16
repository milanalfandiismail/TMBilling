(function () {
    window.__TM_TVStaticParts = window.__TM_TVStaticParts || {};
    window.__TM_TVStaticParts.cycle = {
    renderAll() {
        if (!this.data) return;

        // 1. Render Header Stats & Running Text
        const occ = this.data.occupancy || {};
        const statOcc = document.getElementById('stat-occupancy');
        if (statOcc) {
            statOcc.innerText = `${occ.pc_kosong ?? '-'} / ${occ.total_pc ?? '-'}`;
        }
        const statOccSm = document.getElementById('stat-occupancy-sm');
        if (statOccSm) {
            statOccSm.innerText = `${occ.pc_kosong ?? '-'} / ${occ.total_pc ?? '-'}`;
        }
        const statUtil = document.getElementById('stat-utilization');
        if (statUtil) {
            statUtil.innerText = `${occ.utilisasi ?? 0}%`;
        }

        if (this.data.settings) {
            const wName = this.data.settings.warnet_title || 'TMBilling';
            const titleEl = document.getElementById('warnet-title');
            if (titleEl) titleEl.innerText = wName;
            const logoEl = document.getElementById('warnet-logo');
            if (logoEl) logoEl.innerText = this.getInitials(wName);

            const runningTextEl = document.getElementById('tv-running-text');
            if (runningTextEl) {
                const text = this.data.settings.running_text || 'Selamat datang di TMBilling! Nikmati koneksi internet ultra cepat, hardware gaming premium, dan kenyamanan terbaik.';
                runningTextEl.innerText = text;
            }
        }

        // Total PC & Promo badges
        const totalPcBadge = document.getElementById('total-pc-badge');
        if (totalPcBadge) {
            totalPcBadge.innerText = `${(this.data.pc_list || []).length} PC`;
        }
        const promoCountBadge = document.getElementById('promo-count-badge');
        if (promoCountBadge) {
            promoCountBadge.innerText = `${(this.data.promos || []).length} Paket`;
        }
        const kantinCountBadge = document.getElementById('kantin-count-badge');
        if (kantinCountBadge) {
            kantinCountBadge.innerText = `${(this.data.menu_items || []).length} Menu`;
        }

        // 2. Render Komponen dengan Independent Cycling
        this.handlePromoCycling();
        this.handlePcCycling();
        this.handleKantinCycling();
    },

    // ==========================================
    // 🏷️ PAKET BILLING (Independent Cycling)
    // ==========================================
    handlePromoCycling() {
        const pageBadge = document.getElementById('promo-page-badge');
        const isCyclingNeeded = this.promoPlaylist.length > 1;

        if (!isCyclingNeeded) {
            // Statis Total: Hentikan timer jika ada, sembunyikan badge paginasi
            if (this.promoTimer) {
                clearInterval(this.promoTimer);
                this.promoTimer = null;
            }
            if (pageBadge) pageBadge.classList.add('hidden');
            this.renderPromoPage(0);
        } else {
            // Auto-Cycling: Tampilkan badge paginasi dan jalankan timer 7 detik jika belum jalan
            if (pageBadge) pageBadge.classList.remove('hidden');
            this.renderPromoPage(this.currentPromoIndex);

            if (!this.promoTimer) {
                this.promoTimer = setInterval(() => {
                    this.currentPromoIndex = (this.currentPromoIndex + 1) % this.promoPlaylist.length;
                    this.renderPromoPage(this.currentPromoIndex, true);
                }, 7000);
            }
        }
    }
    };
})();
