(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.formatter = ns.formatter || {};
    Object.assign(ns.formatter, {
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    normalize(detailJson) {
        if (!detailJson) return null;
        if (typeof detailJson === 'string') {
            try {
                return JSON.parse(detailJson);
            } catch (e) {
                return detailJson;
            }
        }
        return detailJson;
    },

    formatCurrency(val) {
        if (typeof val === 'number') {
            return 'Rp ' + val.toLocaleString('id-ID');
        }
        return val;
    },

    formatKey(key) {
        if (!key) return '';
        let result = key.replace(/_/g, ' ');
        result = result.replace(/([A-Z])/g, ' $1');
        result = result.trim();
        return result.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    },

    formatValue(key, val) {
        if (val === null || val === undefined) return '-';
        const keyLower = key.toLowerCase();
        if (keyLower.includes('jumlah') || keyLower.includes('harga') || keyLower.includes('amount') || keyLower.includes('modal') || keyLower.includes('total') || keyLower.includes('saldo')) {
            return this.formatCurrency(val);
        }
        if (keyLower.includes('durasi') || keyLower.includes('menit')) {
            if (typeof val === 'number') {
                return val + ' Menit';
            }
        }
        return val;
    },
    resolveTheme(action) {
        const act = (action || '').toUpperCase();

        if (act.includes('REFUND'))
            return { icon: '🔄', title: 'Detail Refund', border: 'border-red-500/30', text: 'text-red-400' };
        if (act.includes('BLACKOUT'))
            return { icon: '⚡', title: 'Insiden Blackout (Mati Lampu)', border: 'border-amber-500/30', text: 'text-amber-400' };
        if (act.startsWith('BUKA_') || act.includes('TUTUP_SESI') || act === 'PINDAH_PC' || act === 'TAMBAH_WAKTU')
            return { icon: '🎮', title: 'Detail Sesi & Billing', border: 'border-emerald-500/30', text: 'text-emerald-400' };
        if (act === 'TRANSAKSI_MENU' || act.includes('MENU'))
            return { icon: '🍔', title: 'Detail Kantin & POS', border: 'border-amber-500/30', text: 'text-amber-400' };
        if (act.includes('MEMBER'))
            return { icon: '👤', title: 'Detail Member', border: 'border-purple-500/30', text: 'text-purple-400' };
        if (act.startsWith('SHIFT_'))
            return { icon: '💵', title: 'Detail Shift Kasir', border: 'border-cyan-500/30', text: 'text-cyan-400' };
        if (act.includes('PAKET'))
            return { icon: '💳', title: 'Detail Paket Billing', border: 'border-blue-500/30', text: 'text-blue-400' };
        if (act.includes('PC') || act.includes('GRUP') || act.includes('BATCH_') || act.includes('WOL_'))
            return { icon: '🖥️', title: 'Detail Unit PC / Zona', border: 'border-indigo-500/30', text: 'text-indigo-400' };
        if (act.includes('USER') || act.includes('LOGIN') || act.includes('LOGOUT') || act.includes('IP_WHITELIST'))
            return { icon: '🔑', title: 'Detail Akun & Keamanan', border: 'border-neutral-500/30', text: 'text-neutral-300' };
        if (act.includes('TIKET') || act.includes('MAINTENANCE'))
            return { icon: '🛠️', title: 'Detail Perawatan PC', border: 'border-orange-500/30', text: 'text-orange-400' };
        if (act.includes('CLEAR_') || act.includes('DELETE_STRUK') || act.includes('CLEANUP'))
            return { icon: '🧹', title: 'Pembersihan Log & Riwayat', border: 'border-rose-500/30', text: 'text-rose-400' };
        if (act.includes('SETTINGS') || act.includes('BACKUP') || act.includes('MIGRATION') || act.includes('SCHEDULER') || act.includes('DB_') || act.includes('UPDATE'))
            return { icon: '⚙️', title: 'Sistem & Konfigurasi', border: 'border-sky-500/30', text: 'text-sky-400' };

        return { icon: '📄', title: 'Detail Data', border: 'border-[#1c1c1c]', text: 'text-neutral-400' };
    },
    format(detailJson, action) {
        const data = this.normalize(detailJson);
        if (!data) return '';

        const actUpper = (action || '').toUpperCase();

        if (actUpper.includes('REFUND')) {
            return this.formatRefund(data);
        } else if (actUpper.includes('DELETE_STRUK')) {
            return this.formatDeleteStruk(data);
        } else if (actUpper.includes('EDIT_PAKET')) {
            return this.formatEditPaket(data);
        } else if (typeof data === 'object') {
            const theme = this.resolveTheme(action);
            const headerHtml = `
                <div class="text-xs font-bold uppercase ${theme.text} tracking-wider flex items-center gap-1.5 mb-2">
                    <span>${theme.icon}</span> ${theme.title}
                </div>`;

            if (Array.isArray(data)) {
                return `
                    <div class="p-3 bg-[#0c0c0c] border ${theme.border} rounded-lg space-y-1">
                        ${headerHtml}
                        ${this.formatGenericArray(data)}
                    </div>`;
            } else {
                return `
                    <div class="p-3 bg-[#0c0c0c] border ${theme.border} rounded-lg space-y-1">
                        ${headerHtml}
                        ${this.formatGenericObject(data)}
                    </div>`;
            }
        }
        return `<div class="p-2.5 bg-[#0c0c0c] border border-[#1c1c1c] rounded-lg text-xs text-neutral-300 font-mono">${Utils.escapeHtml(String(data))}</div>`;
    }
    });
})();
