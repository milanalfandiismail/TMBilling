(function () {
    window.__TM_TVParts = window.__TM_TVParts || {};
    window.__TM_TVParts.carousel = {
    renderRules() {
        const container = document.getElementById('rules-list-container');
        if (!container) return;

        const rules = (this.data.settings && this.data.settings.warnet_rules) || [];
        if (rules.length === 0) {
            container.innerHTML = '<li class="text-neutral-500">Tidak ada pengumuman tertulis</li>';
            return;
        }

        container.innerHTML = rules.map(rule => {
            return `<li class="flex items-start gap-3">
                <span class="w-1.5 h-1.5 rounded-full bg-neutral-600 mt-2 shrink-0"></span>
                <span>${rule}</span>
            </li>`;
        }).join('');
    },
    startCarousel() {
        const rotate = () => {
            if (this.activeSlides.length === 0) return;

            // Hide current slide
            const prevSlideId = this.activeSlides[this.currentSlideIndex];
            const prevSlideEl = document.getElementById(prevSlideId);
            if (prevSlideEl) {
                prevSlideEl.classList.add('hidden');
                prevSlideEl.classList.remove('slide-fade-active');
            }

            // Go to next slide
            this.currentSlideIndex = (this.currentSlideIndex + 1) % this.activeSlides.length;

            const nextSlideId = this.activeSlides[this.currentSlideIndex];
            const nextSlideEl = document.getElementById(nextSlideId);
            if (nextSlideEl) {
                nextSlideEl.classList.remove('hidden');
                // Trigger reflow for transition
                void nextSlideEl.offsetWidth;
                nextSlideEl.classList.add('slide-fade-active');
            }

            this.slideStartTime = Date.now();
            this.resetProgressBar();
        };

        this.slideStartTime = Date.now();
        this.resetProgressBar();

        this.slideInterval = setInterval(rotate, this.slideDuration);

        // Progress bar ticks every 100ms
        this.progressInterval = setInterval(() => {
            const elapsed = Date.now() - this.slideStartTime;
            const percentage = Math.min((elapsed / this.slideDuration) * 100, 100);
            const progressEl = document.getElementById('slide-progress');
            if (progressEl) {
                progressEl.style.width = `${percentage}%`;
            }
        }, 100);
    },
    resetProgressBar() {
        const progressEl = document.getElementById('slide-progress');
        if (progressEl) {
            progressEl.style.width = '0%';
        }
    }
    };
})();
