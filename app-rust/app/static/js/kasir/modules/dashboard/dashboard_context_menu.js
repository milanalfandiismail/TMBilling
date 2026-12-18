/**
 * Dashboard - Context Menu Sub-module
 * Menangani context menu klik kanan PC card (quick billing, kunci meja, restart, shutdown, trigger screenshot).
 */
window.Dashboard = window.Dashboard || {};
Object.assign(window.Dashboard, {
    showContextMenu(event, pcId) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this.closeContextMenu();

        const pc = this.lastData?.pc_list?.find(p => p.id === pcId);
        if (!pc) return;

        const isSystemMode = pc.is_system_mode || pc.status === 'system' || (pc.sesi_detail?.tipe === 'admin' && ((pc.sesi_detail?.nama_guest || '').toUpperCase() === 'SYSTEM' || (pc.sesi_detail?.member_nama || '').toUpperCase() === 'SYSTEM'));
        const isAdminMode = !isSystemMode && (pc.is_admin_mode || pc.status === 'admin' || pc.sesi_detail?.tipe === 'admin');
        const hasMac = !!pc.mac_address;
        const hasSesi = !isSystemMode && !isAdminMode && !!(pc.sesi_detail && pc.sesi_detail.tipe !== 'admin');

        const menu = document.createElement('div');
        menu.id = 'pc-context-menu';
        menu.className = [
            'fixed z-[9999] min-w-[200px] py-1.5',
            'bg-[#141414] border border-[#2a2a2a] rounded-xl shadow-2xl'
        ].join(' ');

        // Context Menu khusus untuk Mode SYSTEM (Operasional dinonaktifkan, hanya Clear Sesi & Detail)
        if (isSystemMode) {
            window.__TM_DashboardContextMenu.renderSystem(menu, pcId, pc);
        } else {
            // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
            window.__TM_DashboardContextMenu.renderGeneral(menu, pcId, pc, isAdminMode, hasMac, hasSesi);
        }

        document.body.appendChild(menu);
        const mw = menu.offsetWidth || 210;
        const mh = menu.offsetHeight || 220;
        let x = event.clientX;
        let y = event.clientY;
        if (x + mw > window.innerWidth) x = window.innerWidth - mw - 8;
        if (y + mh > window.innerHeight) y = window.innerHeight - mh - 8;
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';

        this.setupContextMenuListeners();
    },

    setupContextMenuListeners() {
        if (this._ctxOutsideHandler) {
            document.removeEventListener('click', this._ctxOutsideHandler);
            document.removeEventListener('contextmenu', this._ctxOutsideHandler);
        }
        if (this._ctxKeydownHandler) {
            document.removeEventListener('keydown', this._ctxKeydownHandler);
        }
        this._ctxOutsideHandler = (e) => {
            const menu = document.getElementById('pc-context-menu');
            if (menu && !menu.contains(e.target)) {
                this.closeContextMenu();
            }
        };
        this._ctxKeydownHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeContextMenu();
            }
        };
        setTimeout(() => {
            document.addEventListener('click', this._ctxOutsideHandler);
            document.addEventListener('contextmenu', this._ctxOutsideHandler);
            document.addEventListener('keydown', this._ctxKeydownHandler);
        }, 10);
    },

    closeContextMenu() {
        const el = document.getElementById('pc-context-menu');
        if (el) el.remove();
        if (this._ctxOutsideHandler) {
            document.removeEventListener('click', this._ctxOutsideHandler);
            document.removeEventListener('contextmenu', this._ctxOutsideHandler);
            this._ctxOutsideHandler = null;
        }
        if (this._ctxKeydownHandler) {
            document.removeEventListener('keydown', this._ctxKeydownHandler);
            this._ctxKeydownHandler = null;
        }
    },


});
