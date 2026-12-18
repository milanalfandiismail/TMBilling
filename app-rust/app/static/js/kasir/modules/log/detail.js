(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.log = ns.log || {};
    Object.assign(ns.log, {
    openDetail(index) {
        const log = this.filteredLogs[index];
        if (!log) return;

        const modal = document.getElementById('modal-log-detail');
        if (!modal) return;

        // Populate fields
        const elTime = document.getElementById('log-detail-time');
        const elUser = document.getElementById('log-detail-user');
        const elCat = document.getElementById('log-detail-category');
        const elIp = document.getElementById('log-detail-ip');
        const elAct = document.getElementById('log-detail-action');
        const elDesc = document.getElementById('log-detail-desc');
        const elAgent = document.getElementById('log-detail-agent');
        const elAgentBox = document.getElementById('log-detail-agent-box');
        const elJsonBox = document.getElementById('log-detail-json-box');
        const elJsonContent = document.getElementById('log-detail-json-content');
        const elRaw = document.getElementById('log-detail-raw-content');

        if (elTime) elTime.innerText = log.timestamp || '-';
        if (elUser) elUser.innerText = log.user || 'system';
        if (elCat) elCat.innerText = log.category || 'SYSTEM';
        if (elIp) elIp.innerText = log.ip_address || '-';
        if (elAct) elAct.innerText = log.action || '-';
        if (elDesc) elDesc.innerText = log.detail || '-';

        if (elAgent && elAgentBox) {
            if (log.browser_agent && log.browser_agent !== '-') {
                elAgent.innerText = log.browser_agent;
                elAgentBox.classList.remove('hidden');
            } else {
                elAgentBox.classList.add('hidden');
            }
        }

        if (elJsonBox && elJsonContent) {
            if (log.detail_json) {
                try {
                    elJsonContent.innerHTML = ns.formatter.format(log.detail_json, log.action);
                    elJsonBox.classList.remove('hidden');
                } catch (e) {
                    elJsonBox.classList.add('hidden');
                }
            } else {
                elJsonBox.classList.add('hidden');
            }
        }

        if (elRaw) {
            const rawStr = log.raw || (typeof log.detail_json === 'string' ? log.detail_json : JSON.stringify(log, null, 2));
            elRaw.innerText = rawStr;
            elRaw.classList.add('hidden');
        }

        modal.classList.remove('hidden');
    },

    closeDetail() {
        const modal = document.getElementById('modal-log-detail');
        if (modal) modal.classList.add('hidden');
    },
    });
})();
