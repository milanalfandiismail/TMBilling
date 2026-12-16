// app/static/js/kasir/modules/screenshot/screenshot_tabs.js

(function () {
    window.__TM_ScreenshotParts = window.__TM_ScreenshotParts || {};
    Object.assign(window.__TM_ScreenshotParts, {
    renderGroupTabs() {
        const tabsContainer = document.getElementById('screenshot-group-tabs');
        if (!tabsContainer) return;

        if (!this.groups || this.groups.length === 0) {
            tabsContainer.innerHTML = '<span class="text-[11px] 2xl:text-xs text-neutral-500 py-1">Belum ada grup PC</span>';
            return;
        }

        const tabsHtml = this.groups.map(g => {
            const count = (this.cachedData || []).filter(p => Number(p.pc_grup_id) === Number(g.id)).length;
            const isActive = Number(this.currentGrupId) === Number(g.id);
            const gColor = Utils.escapeHtml(g.warna || '#3B82F6');

            if (isActive) {
                return `
                    <button type="button"  data-on-click="Screenshot.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#161616] text-white border shadow-sm"
                        style="border-color: ${gColor};">
                        <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full" style="background-color: ${gColor};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#242424] text-neutral-200 font-bold">${count} PC</span>
                    </button>
                `;
            } else {
                return `
                    <button type="button"  data-on-click="Screenshot.selectGroup" data-on-click-args='${JSON.stringify([g.id]).split("'").join("&#39;")}'
                        class="px-2.5 sm:px-3 2xl:px-3.5 py-1 sm:py-1.5 2xl:py-2 rounded text-xs 2xl:text-sm font-bold transition-all flex items-center gap-1.5 2xl:gap-2 shrink-0 bg-[#0c0c0c] hover:bg-[#141414] text-neutral-400 hover:text-neutral-200 border border-[#1c1c1c]">
                        <span class="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full opacity-60" style="background-color: ${gColor};"></span>
                        <span class="tracking-wide uppercase">${Utils.escapeHtml(g.nama.toUpperCase())}</span>
                        <span class="text-[10px] 2xl:text-xs px-1.5 2xl:px-2 py-0.2 2xl:py-0.5 rounded font-mono bg-[#141414] text-neutral-500 font-semibold">${count} PC</span>
                    </button>
                `;
            }
        }).join('');

        tabsContainer.innerHTML = tabsHtml;
    },

    selectGroup(grupId) {
        this.currentGrupId = Number(grupId);
        this.renderGroupTabs();
        this.renderGrid();
    },

    async triggerActiveGroup() {
        const activeGroup = (this.groups || []).find(g => Number(g.id) === Number(this.currentGrupId));
        const groupName = activeGroup ? activeGroup.nama.toUpperCase() : 'Grup';
        const pcsInGroup = (this.cachedData || []).filter(p => Number(p.pc_grup_id) === Number(this.currentGrupId));

        if (!pcsInGroup.length) {
            Toast.show(`Tidak ada PC aktif di grup ${groupName}`, "info");
            return;
        }

        const confirmed = confirm(`Picu screenshot untuk ${pcsInGroup.length} PC di grup ${groupName}?`);
        if (!confirmed) return;

        try {
            let successCount = 0;
            for (const pc of pcsInGroup) {
                try {
                    await API.request(`/api/v1/kasir/monitor/screenshot/trigger/${pc.pc_id}`, {
                        method: 'POST'
                    });
                    successCount++;
                } catch (e) {
                    console.error(`Gagal trigger PC ${pc.pc_kode}:`, e);
                }
            }
            Toast.show(`Perintah screenshot dikirim ke ${successCount} PC (${groupName})`, "success");
            setTimeout(() => this.load(), 3000);
        } catch (error) {
            console.error("Error trigger group screenshot:", error);
            Toast.show("Terjadi kesalahan saat memicu screenshot", "error");
        }
    },

    async triggerAll() {
        return this.triggerActiveGroup();
    },

    async triggerSingle(pcId) {
        try {
            const data = await API.request(`/api/v1/kasir/monitor/screenshot/trigger/${pcId}`, {
                method: 'POST'
            });
            if (data && data.success) {
                Toast.show(`Perintah screenshot dikirim`, "success");
                setTimeout(() => this.load(), 3000);
            } else {
                Toast.show(data?.error || "Gagal mengirim perintah", "error");
            }
        } catch (error) {
            console.error("Error:", error);
            Toast.show("Kesalahan jaringan", "error");
        }
    },
    });
})();
