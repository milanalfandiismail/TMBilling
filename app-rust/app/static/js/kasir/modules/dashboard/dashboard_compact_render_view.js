window.__TMCompactRenderParts = window.__TMCompactRenderParts || {};
window.__TMCompactRenderParts.render = function (data) {
        const container = document.getElementById('pc-area');
        if (!container) {
            console.error('[CompactGrid] #pc-area not found!');
            return;
        }

        let html = '';
        const meta = data.grup_meta || {};
        const allGroups = Object.keys(data.by_grup || {});
        const groupsToRender = Dashboard.activeGrup === 'semua'
            ? allGroups.sort((a, b) => {
                const idA = Number(meta[a]?.id || 0);
                const idB = Number(meta[b]?.id || 0);
                return idA !== idB ? idA - idB : a.localeCompare(b);
            })
            : [Dashboard.activeGrup];

        const isAdmin = (document.body.dataset.kasirRole || '') === 'admin';
        const isMobile = window.innerWidth < 768;
        const capacity = this._getScreenCapacity();

        groupsToRender.forEach(grupKey => {
            html += window.__TMCompactRenderGroup.build(this, data, grupKey, { isAdmin, isMobile, capacity });
        });
        const emptyStateHtml = `
            <div class="flex flex-col items-center justify-center py-24 text-neutral-500 w-full">
                <div class="w-12 h-12 rounded-full bg-[#141414] border border-[#222] flex items-center justify-center mb-3 text-neutral-500 text-xl">
                    🖥️
                </div>
                <p class="text-xs lg:text-base font-bold uppercase tracking-wider text-neutral-400">Belum Ada Data PC</p>
                <p class="text-[10px] lg:text-xs text-neutral-600 mt-1 text-center">Tambahkan unit PC dan grup di tab data master</p>
            </div>
        `;

        container.innerHTML = html || emptyStateHtml;
        if (window.DashboardSelection) {
            window.DashboardSelection.init();
            window.DashboardSelection.updateUI();
        }

        // Langsung apply border color inline setelah innerHTML agar warna grup tampil di frame pertama tanpa jeda
        if (data && data.pc_list && data.grup_meta) {
            document.querySelectorAll('.pc-card-item').forEach(cardEl => {
                const pcId = parseInt(cardEl.dataset.pcId, 10);
                const pc = data.pc_list.find(p => p.id === pcId);
                if (!pc) return;
                const grup = pc.grup || '';
                const customColor = data.grup_meta?.[grup]?.warna || '#737373';
                const isLostConnection = (pc.status === 'terpakai') && (pc.status_koneksi === 'no_heartbeat' || pc.status_koneksi === 'offline');
                const isOnline = pc.status_koneksi === 'online' || pc.online === true || pc.status === 'terpakai' || pc.is_admin_mode;
                const isSpeedDrop = !isLostConnection && isOnline && this.isNicSpeedDrop(pc.nic_speed);
                if (!isLostConnection && !isSpeedDrop) {
                    cardEl.style.borderColor = `${customColor}80`;
                } else {
                    cardEl.style.borderColor = '';
                }
            });
        }

        this.adjustGridScale();
        requestAnimationFrame(() => {
            this.adjustGridScale();
        });
};
window.__TMCompactRenderParts.adjustGridScale = function () {
        document.querySelectorAll('.manual-grid-viewport').forEach(viewport => {
            const grupKey = viewport.dataset.grup;
            if (grupKey) {
                this.updateGroupSlideUI(grupKey, false);
            }
        });

        document.querySelectorAll('.auto-grid-wrapper').forEach(wrapper => {
            const grid = wrapper.querySelector('.auto-grid-container');
            if (grid) {
                grid.style.width = '100%';
                grid.style.transform = 'none';
            }
            wrapper.style.height = '';
        });
};
