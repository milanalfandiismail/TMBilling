// app/static/js/kasir/modules/settings/settings_general_payment_logic.js
(function () {
    window.__TM_SettingsGeneralParts = window.__TM_SettingsGeneralParts || {};
    window.__TM_SettingsGeneralParts.payment_logic = {
    async savePaymentMethods(silent = false) {
        const val = (this.currentPaymentMethods || []).join(',');
        try {
            await API.request('/api/v1/kasir/settings/payment_methods', {
                method: 'PUT',
                body: JSON.stringify({ value: val })
            });
            if (!silent) {
                Toast.success('Metode pembayaran berhasil disimpan');
            }
        } catch (err) {
            Toast.error('Gagal menyimpan metode pembayaran: ' + err.message);
        }
    },
    renderPaymentMethods() {
        const listEl = document.getElementById('payment-methods-list');
        const presetsEl = document.getElementById('payment-quick-presets');
        const countBadge = document.getElementById('payment-methods-count');

        if (!this.currentPaymentMethods || this.currentPaymentMethods.length === 0) {
            this.currentPaymentMethods = ['Tunai', 'QRIS', 'Transfer Bank'];
        }

        if (countBadge) {
            countBadge.innerText = `${this.currentPaymentMethods.length} Aktif`;
        }

        // Render Quick Preset Chips
        if (presetsEl) {
            const currentLower = this.currentPaymentMethods.map(m => m.toLowerCase());
            const available = (this.paymentPresets || ['QRIS', 'Transfer Bank', 'DANA', 'GoPay', 'OVO', 'ShopeePay']).filter(p => !currentLower.includes(p.toLowerCase()));
            if (available.length === 0) {
                presetsEl.innerHTML = `<span class="text-[10px] text-neutral-500 italic">Semua preset populer sudah aktif</span>`;
            } else {
                // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                presetsEl.innerHTML = available.map(p => `
                    <button type="button" data-method="${Utils.escapeHtml(p)}"  data-on-click="Settings.addPaymentMethod" data-on-click-el
                        class="px-2 xl:px-2.5 2xl:px-3 py-0.5 xl:py-1 2xl:py-1.5 rounded bg-[#111] hover:bg-[#1f1f1f] border border-[#262626] hover:border-neutral-500 text-[10px] sm:text-xs xl:text-xs 2xl:text-sm font-medium text-neutral-300 hover:text-neutral-100 transition-all flex items-center gap-1 active:scale-95 shadow-sm">
                        <i class="fa-solid fa-plus text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm text-neutral-400"></i>
                        <span>${Utils.escapeHtml(p)}</span>
                    </button>
                `).join('');
            }
        }

        // Render Active Payment Methods Grid Chips
        if (!listEl) return;

        listEl.innerHTML = this.currentPaymentMethods.map((method, index) => {
            const isTunai = method.toLowerCase() === 'tunai';
            const icon = isTunai ? 'fa-money-bill-wave text-emerald-400' :
                         method.toLowerCase().includes('qris') ? 'fa-qrcode text-amber-400' :
                         method.toLowerCase().includes('bank') ? 'fa-building-columns text-blue-400' :
                         'fa-wallet text-indigo-400';

            if (isTunai) {
                return `
                <div class="flex items-center justify-between px-2.5 py-1.5 xl:py-2 2xl:py-2.5 bg-[#0a0a0a] border border-[#1f1f1f] rounded text-xs xl:text-sm 2xl:text-base">
                    <span class="flex items-center gap-1.5 text-neutral-200 font-bold truncate">
                        <i class="fa-solid ${icon} text-xs xl:text-sm 2xl:text-base shrink-0"></i>
                        <span class="truncate">${method}</span>
                    </span>
                    <span class="px-1.5 sm:px-2 xl:px-2.5 2xl:px-3 py-0.5 xl:py-1 2xl:py-1.5 rounded text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                        🔒 Wajib
                    </span>
                </div>`;
            }

            return `
            <div class="flex items-center justify-between px-2.5 py-1.5 xl:py-2 2xl:py-2.5 bg-[#0a0a0a] hover:bg-[#111] border border-[#1f1f1f] hover:border-[#2a2a2a] rounded text-xs xl:text-sm 2xl:text-base transition-colors group">
                <span class="flex items-center gap-1.5 text-neutral-200 font-medium truncate">
                    <i class="fa-solid ${icon} text-xs xl:text-sm 2xl:text-base shrink-0"></i>
                    <span class="truncate">${method}</span>
                </span>
                <button type="button"  data-on-click="Settings.confirmRemovePaymentMethod" data-on-click-args='${JSON.stringify([index]).split("'").join("&#39;")}'
                    class="text-neutral-500 hover:text-red-400 p-0.5 transition-colors shrink-0"
                    title="Hapus ${method}">
                    <i class="fa-solid fa-trash-can text-[11px] xl:text-xs 2xl:text-sm"></i>
                </button>
            </div>`;
        }).join('');
    },
    };
})();
