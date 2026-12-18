// App auth and navigation setup
(function () {
    window.__TM_AppParts = window.__TM_AppParts || {};
    Object.assign(window.__TM_AppParts, {
    async checkAuth() {
        try {
            const result = await API.auth.check();
            this.user = result;
            if (!result.logged_in) {
                window.location.href = '/kasir/login';
                return false;
            }

            const userInfo = document.getElementById('user-info');
            if (userInfo && result.username) {
                const displayName = result.nama_lengkap || result.username;
                // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                userInfo.innerHTML = `
                    <div class="w-9 h-9 rounded bg-neutral-100 flex items-center justify-center text-sm font-bold text-[#050505] shrink-0">
                        ${Utils.escapeHtml(displayName.charAt(0).toUpperCase())}
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="text-sm font-semibold text-neutral-200 lg:truncate break-words whitespace-normal">${Utils.escapeHtml(displayName)}</div>
                        <div class="text-[10px] text-neutral-400 font-medium flex items-center gap-1.5">
                            <span class="w-1.5 h-1.5 rounded-full bg-neutral-500"></span>
                            Online
                        </div>
                    </div>
                `;
            }
            return true;
        } catch (err) {
            console.error('[Auth] Error:', err);
            window.location.href = '/kasir/login';
            return false;
        }
    },
    setupNavigation() {
        document.querySelectorAll('.tab-btn:not([data-on-click])').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                if (tab) this.switchTab(tab);
            });
        });
    },
    });
})();
