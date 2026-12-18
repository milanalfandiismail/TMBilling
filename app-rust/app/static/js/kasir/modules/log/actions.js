(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.log = ns.log || {};
    Object.assign(ns.log, {
    async clear() {
        const modalHtml = `
            <div class="text-left space-y-3">
                <div class="text-center">
                    <p class="text-xs sm:text-sm text-neutral-200 font-bold uppercase tracking-wider">Bersihkan Semua Audit Log?</p>
                    <p class="text-[11px] sm:text-xs text-neutral-400 mt-1">Tindakan ini akan mengosongkan riwayat log aktif di dashboard.</p>
                </div>
                <div class="p-3 bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg text-xs space-y-2">
                    <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" id="chk-auto-archive" checked class="rounded border-neutral-700 bg-neutral-900 text-blue-500 focus:ring-0">
                        <span class="text-neutral-300 font-medium">Buat file arsip otomatis (.jsonl.gz)</span>
                    </label>
                    <p class="text-[10px] text-neutral-500 pl-5">File arsip disimpan di folder <code class="text-neutral-400">logs/archives/</code> untuk audit trail masa depan.</p>
                </div>
            </div>`;

        Modal.confirm(modalHtml, async () => {
            const archive = document.getElementById('chk-auto-archive') ? document.getElementById('chk-auto-archive').checked : true;
            try {
                const res = await API.report.clearLogs(archive);
                Toast.success(res.message || 'Log berhasil dibersihkan');
                this.load();
            } catch (err) {
                Toast.error(err.message || 'Gagal membersihkan log');
            }
        });
    },

    exportLogs() {
        const filterInput = document.getElementById('filter-log');
        const filter = filterInput ? filterInput.value.trim() : '';
        window.open(API.report.exportLogsUrl(filter), '_blank');
    },

    exportPDF() {
        const filterInput = document.getElementById('filter-log');
        const filter = filterInput ? filterInput.value.trim() : '';
        let url = '/api/v1/kasir/report/export/audit-pdf';
        if (filter) url += `?filter=${encodeURIComponent(filter)}`;
        window.open(url, '_blank');
    }
    });
})();
