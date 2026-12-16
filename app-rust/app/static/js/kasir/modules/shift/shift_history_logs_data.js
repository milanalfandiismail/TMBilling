(function () {
    const ns = window.__TM_ShiftHistory || (window.__TM_ShiftHistory = {});
    ns.logsData = {
    async loadUserLogs(params = {}, isSilent = false) {
        const container = document.getElementById('user-logs-rows');
        if (!container) return;

        if (!isSilent) {
            this.userLogsCurrentPage = 1;
        }

        if (!isSilent && (!this._lastStaffLogs || this._lastStaffLogs.length === 0) && typeof Skeleton !== 'undefined') {
            container.innerHTML = Skeleton.tableRows(5, 6);
        }

        try {
            const search = document.getElementById('filter-user-logs-search')?.value?.trim() || '';
            const actionType = document.getElementById('filter-user-logs-action')?.value || '';

            const res = await API.report.logs(search, 200, '');
            const rawLogs = res.logs || [];

            // Filter log khusus aktivitas operasional staf (eksklusi ketat seluruh aktivitas member)
            const staffLogs = rawLogs.filter(log => {
                const act = (log.action || '').toUpperCase();

                // 1. Tolak segala log yang berelasi dengan member (member bukan staf)
                if (act.includes('MEMBER')) return false;

                // 2. Whitelist aksi operasional dan administratif staf
                const isStaffAction =
                    act.startsWith('SHIFT_') ||
                    act.endsWith('_USER') ||
                    act.includes('KUOTA') ||
                    ['LOGIN', 'LOGOUT', 'LOGIN_GAGAL', 'LOGIN_KASIR_BENEFIT', 'CLIENT_ADMIN_LOGIN', 'EMERGENCY_LOGIN', 'DELETE_STRUK', 'CLEAR_LOG', 'CLEAR_ALL_HISTORY', 'RESET_ADMIN'].includes(act) ||
                    act.startsWith('IP_WHITELIST');

                if (!isStaffAction) return false;

                // 3. Filter berdasarkan dropdown kategori aksi jika dipilih
                if (actionType === 'SHIFT') {
                    if (!act.startsWith('SHIFT_')) return false;
                } else if (actionType === 'USER') {
                    if (!act.endsWith('_USER')) return false;
                } else if (actionType === 'KUOTA') {
                    if (!act.includes('KUOTA')) return false;
                } else if (actionType === 'LOGIN') {
                    if (!['LOGIN', 'LOGOUT', 'LOGIN_GAGAL', 'LOGIN_KASIR_BENEFIT', 'CLIENT_ADMIN_LOGIN', 'EMERGENCY_LOGIN'].includes(act)) return false;
                } else if (actionType === 'AUDIT') {
                    if (!['DELETE_STRUK', 'CLEAR_LOG', 'CLEAR_ALL_HISTORY', 'RESET_ADMIN'].includes(act) && !act.startsWith('IP_WHITELIST')) return false;
                } else if (actionType) {
                    if (!act.includes(actionType.toUpperCase())) return false;
                }

                return true;
            });

            const newFingerprint = JSON.stringify({ search, actionType, count: staffLogs.length, top: staffLogs[0]?.timestamp });
            if (isSilent && this._lastUserLogsFingerprint === newFingerprint) {
                return; // Data tidak berubah
            }
            this._lastUserLogsFingerprint = newFingerprint;
            this._lastStaffLogs = staffLogs;

            this.renderUserLogsTable();
        } catch (err) {
            container.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-6 text-red-400 text-xs">
                        Error memuat log: ${Utils.escapeHtml(err.message)}
                    </td>
                </tr>
            `;
            this.renderUserLogsPagination(0);
        }
    },

    formatTime(dt) {
        if (!dt) return '-';
        if (typeof dt === 'string' && (dt.includes('WITA') || dt.includes('WIB') || dt.includes('WIT') || dt.includes('/'))) {
            return dt;
        }
        try {
            const d = new Date(dt.endsWith('Z') ? dt : dt + 'Z');
            if (isNaN(d.getTime())) return dt;
            return d.toLocaleString('id-ID', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit'
            });
        } catch (e) {
            return dt;
        }
    },

    formatTimeOnly(dt) {
        if (!dt) return '...';
        if (typeof dt === 'string') {
            const match = dt.match(/\b(\d{1,2}:\d{2})\b/);
            if (match) return match[1];
        }
        try {
            const d = new Date(dt.endsWith('Z') ? dt : dt + 'Z');
            if (isNaN(d.getTime())) return dt;
            return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return dt;
        }
    },

    refreshUserLogsLive() {
        if (App.currentTab !== 'user_logs') return;
        return this.loadUserLogs({}, true);
    }
    };
})();
