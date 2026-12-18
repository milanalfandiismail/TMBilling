// app/static/js/public/games.js
window.__TMGamesParts = window.__TMGamesParts || {};
window.__TMGamesParts.data = {
        async init() {
            this.bindEvents();
            await this.fetchCategories();
            await this.fetchGames();
        },

        bindEvents() {
            const searchInput = document.getElementById('search-game');
            if (searchInput) {
                let timeout;
                searchInput.addEventListener('input', (e) => {
                    clearTimeout(timeout);
                    timeout = setTimeout(() => {
                        this.searchQuery = e.target.value.toLowerCase().trim();
                        this.renderGames();
                    }, 250);
                });
            }
        },

        async fetchCategories() {
            try {
                const res = await fetch('/api/v1/public/game/kategori');
                const json = await res.json();
                if (json.success) {
                    this.categories = json.data || [];
                    this.renderCategories();
                }
            } catch (err) {
                console.error("Gagal mengambil kategori:", err);
            }
        },

        async fetchGames() {
            try {
                const res = await fetch('/api/v1/public/game/all');
                const json = await res.json();
                if (json.success) {
                    this.games = json.data || [];
                    this.renderGames();
                }
            } catch (err) {
                console.error("Gagal mengambil daftar software/game:", err);
                const grid = document.getElementById('game-grid');
                if (grid) grid.innerHTML = '<div class="col-span-full text-center text-red-500 py-10 font-mono text-xs">Gagal memuat data. Silakan muat ulang halaman.</div>';
            }
        },

        setType(type) {
            this.currentType = type;
            ['all', 'game', 'aplikasi'].forEach(t => {
                const btn = document.getElementById(`btn-tipe-${t}`);
                if (btn) {
                    if (t === type) {
                        btn.className = "px-4 py-1.5 rounded-full text-xs font-bold transition-all bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]";
                    } else {
                        btn.className = "px-4 py-1.5 rounded-full text-xs font-bold transition-all bg-[#0f0f0f] text-neutral-400 border border-[#1f1f1f] hover:text-white hover:border-neutral-700";
                    }
                }
            });
            this.renderGames();
        },
};
