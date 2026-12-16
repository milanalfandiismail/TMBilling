(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.formatter = ns.formatter || {};
    Object.assign(ns.formatter, {
    formatRefund(data) {
        const title = "Detail Refund";
        let itemsHtml = '';
        const order = [
            { key: 'no_nota_refund', label: 'No. Nota Refund' },
            { key: 'no_nota_original', label: 'No. Nota Asal' },
            { key: 'jumlah_refund', label: 'Jumlah Refund' },
            { key: 'saldo_sebelum', label: 'Saldo/Durasi Sebelum' },
            { key: 'saldo_sesudah', label: 'Saldo/Durasi Sesudah' },
            { key: 'durasi_beli_sebelum', label: 'Durasi Sebelum' },
            { key: 'durasi_beli_sesudah', label: 'Durasi Sesudah' },
            { key: 'durasi_dikurangi', label: 'Durasi Dikurangi' },
            { key: 'username', label: 'Username Member' },
            { key: 'nama_guest', label: 'Nama Guest' }
        ];

        order.forEach(item => {
            if (data[item.key] !== undefined && data[item.key] !== null) {
                const val = this.formatValue(item.key, data[item.key]);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(item.label)}</span>
                        <span class="text-neutral-200 font-mono font-bold">${this.escapeHtml(val)}</span>
                    </div>`;
            }
        });

        Object.keys(data).forEach(k => {
            if (!order.some(item => item.key === k)) {
                const label = this.formatKey(k);
                const val = this.formatValue(k, data[k]);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(label)}</span>
                        <span class="text-neutral-200 font-mono font-bold">${this.escapeHtml(val)}</span>
                    </div>`;
            }
        });

        return `
            <div class="p-3 bg-[#0c0c0c] border border-red-500/30 rounded-lg space-y-2">
                <div class="text-xs font-bold uppercase text-red-400 tracking-wider flex items-center gap-1.5">
                    <span>🔄</span> ${title}
                </div>
                <div class="space-y-1">${itemsHtml}</div>
            </div>`;
    },

    formatDeleteStruk(data) {
        const title = "Detail Penghapusan Struk";
        let itemsHtml = '';
        const order = [
            { key: 'no_nota', label: 'No. Nota' },
            { key: 'jenis', label: 'Jenis Transaksi' },
            { key: 'jumlah', label: 'Jumlah / Nominal' },
            { key: 'tanggal', label: 'Tanggal Transaksi' },
            { key: 'keterangan', label: 'Keterangan' }
        ];

        order.forEach(item => {
            if (data[item.key] !== undefined && data[item.key] !== null) {
                const val = this.formatValue(item.key, data[item.key]);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(item.label)}</span>
                        <span class="text-neutral-200 font-mono font-bold">${this.escapeHtml(val)}</span>
                    </div>`;
            }
        });

        Object.keys(data).forEach(k => {
            if (!order.some(item => item.key === k)) {
                const label = this.formatKey(k);
                const val = this.formatValue(k, data[k]);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(label)}</span>
                        <span class="text-neutral-200 font-mono">${this.escapeHtml(val)}</span>
                    </div>`;
            }
        });

        return `
            <div class="p-3 bg-[#0c0c0c] border border-amber-500/30 rounded-lg space-y-2">
                <div class="text-xs font-bold uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                    <span>🗑️</span> ${title}
                </div>
                <div class="space-y-1">${itemsHtml}</div>
            </div>`;
    },

    formatEditPaket(data) {
        const title = "Perubahan Detail Paket";
        let itemsHtml = '';

        Object.keys(data).forEach(k => {
            const label = this.formatKey(k);
            const valObj = data[k];
            if (valObj && typeof valObj === 'object' && 'old' in valObj && 'new' in valObj) {
                const oldVal = this.formatValue(k, valObj.old);
                const newVal = this.formatValue(k, valObj.new);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs gap-4">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(label)}</span>
                        <span class="text-neutral-200 font-mono font-bold">
                            <span class="text-neutral-500 line-through">${this.escapeHtml(oldVal)}</span> 
                            <span class="text-neutral-400 mx-1">➔</span> 
                            <span class="text-emerald-400">${this.escapeHtml(newVal)}</span>
                        </span>
                    </div>`;
            } else {
                const val = this.formatValue(k, valObj);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/50 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(label)}</span>
                        <span class="text-neutral-200 font-mono">${this.escapeHtml(val)}</span>
                    </div>`;
            }
        });

        return `
            <div class="p-3 bg-[#0c0c0c] border border-blue-500/30 rounded-lg space-y-2">
                <div class="text-xs font-bold uppercase text-blue-400 tracking-wider flex items-center gap-1.5">
                    <span>📝</span> ${title}
                </div>
                <div class="space-y-1">${itemsHtml}</div>
            </div>`;
    },
    });
})();
