(function () {
    window.__TM_TVParts = window.__TM_TVParts || {};
    window.__TM_TVParts.render = {
    renderAll() {
        if (!this.data) return;

        // 1. Render Header Stats & Title
        const occ = this.data.occupancy;
        // PC Tersedia (kosong) / total_pc
        document.getElementById('stat-occupancy').innerText = `${occ.pc_kosong} / ${occ.total_pc}`;
        document.getElementById('stat-utilization').innerText = `${occ.utilisasi}%`;

        // Update Warnet Title, Logo, and Ticker Label
        if (this.data.settings) {
            const wName = this.data.settings.warnet_title || 'TMBilling';
            const titleEl = document.getElementById('warnet-title');
            if (titleEl) {
                titleEl.innerText = wName;
            }
            const logoEl = document.getElementById('warnet-logo');
            if (logoEl) {
                logoEl.innerText = this.getInitials(wName);
            }
            const tickerLabelEl = document.getElementById('ticker-label');
            if (tickerLabelEl) {
                tickerLabelEl.innerText = wName;
            }
        }

        // 2. Render Ticker
        const tickerContainer = document.getElementById('tv-running-text-container');
        const tickerEl = document.getElementById('ticker-text');
        if (tickerEl && this.data.settings) {
            const runningText = this.data.settings.running_text;
            if (runningText && runningText.trim().length > 0) {
                tickerEl.innerText = runningText;
                if (tickerContainer) tickerContainer.classList.remove('hidden');
            } else {
                if (tickerContainer) tickerContainer.classList.add('hidden');
            }
        }

        // 3. Update dynamic configurations & slide listing
        if (this.data.settings) {
            this.slideDuration = (this.data.settings.slide_duration || 15) * 1000;

            // Extract PC groups
            const pcs = this.data.pc_list || [];
            const pcGroupsMap = {};
            pcs.forEach(pc => {
                const g = pc.grup || 'Reguler';
                if (!pcGroupsMap[g]) pcGroupsMap[g] = [];
                pcGroupsMap[g].push(pc);
            });
            const pcGroupsList = Object.keys(pcGroupsMap).sort();
            const pcSlideIds = pcs.length > 0
                ? pcGroupsList.map(g => `slide-pc-${g.toLowerCase().replace(/[^a-z0-9]/g, '-')}`)
                : ['slide-pc-empty'];

            // Extract Promo groups
            const promos = this.data.promos || [];
            const promoGroupsMap = {};
            promos.forEach(p => {
                const g = p.grup || 'Reguler';
                if (!promoGroupsMap[g]) promoGroupsMap[g] = [];
                promoGroupsMap[g].push(p);
            });
            const promoGroupsList = Object.keys(promoGroupsMap).sort();
            const promoSlideIds = promos.length > 0
                ? promoGroupsList.map(g => `slide-promos-${g.toLowerCase().replace(/[^a-z0-9]/g, '-')}`)
                : ['slide-promos-empty'];

            // Adjust active slides based on config
            const enabledIndices = this.data.settings.slides_enabled || [1, 3, 4];

            const newActiveSlides = [];

            if (enabledIndices.includes(1)) {
                newActiveSlides.push(...pcSlideIds);
            }
            if (enabledIndices.includes(3)) {
                newActiveSlides.push(...promoSlideIds);
            }
            if (enabledIndices.includes(4)) {
                newActiveSlides.push('slide-rules');
            }

            if (newActiveSlides.length === 0) {
                newActiveSlides.push('slide-pc-empty');
            }

            // Sync slide visibility if slides changed
            const slidesChanged = JSON.stringify(this.activeSlides) !== JSON.stringify(newActiveSlides);
            if (slidesChanged) {
                // Hide currently showing slide if it's no longer active
                const currentSlideId = this.activeSlides[this.currentSlideIndex];
                if (currentSlideId) {
                    const currentEl = document.getElementById(currentSlideId);
                    if (currentEl) {
                        currentEl.classList.add('hidden');
                        currentEl.classList.remove('slide-fade-active');
                    }
                }

                this.activeSlides = newActiveSlides;
                this.currentSlideIndex = 0;

                // Show first slide in new list
                const firstSlideId = this.activeSlides[0];
                if (firstSlideId) {
                    const firstEl = document.getElementById(firstSlideId);
                    if (firstEl) {
                        firstEl.classList.remove('hidden');
                        void firstEl.offsetWidth;
                        firstEl.classList.add('slide-fade-active');
                    }
                }
                this.slideStartTime = Date.now();
                this.resetProgressBar();
            }
        }

        // 4. Render Individual Slides
        this.renderPCGrid();
        this.renderPromos();
        this.renderRules();
    }
    };
})();
