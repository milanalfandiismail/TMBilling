// app/static/js/kasir/modules/settings/settings_general.js
/**
 * Sub-modul SettingsGeneral untuk pengaturan umum toko/warnet, kiosk,
 * metode pembayaran, CKEditor, TV signage, timezone, dan backup database.
 */

const SettingsGeneral = {
    selectedPollingInterval: 5,
    ckeditorAnnouncementInstance: null,
    currentPaymentMethods: ['Tunai', 'QRIS', 'Transfer Bank'],
    paymentPresets: ['QRIS', 'Transfer Bank', 'DANA', 'GoPay', 'OVO', 'ShopeePay'],

    async initCKEditor() {
        if (typeof ckeditor5 !== 'undefined') {
            window.ClassicEditor = ckeditor5.ClassicEditor;
        }
        if (typeof ClassicEditor === 'undefined') return;

        const editorEl = document.querySelector('#warnet-announcement-editor');
        if (!editorEl || this.ckeditorAnnouncementInstance) return;

        try {
            const plugins = typeof ckeditor5 !== 'undefined' ? [
                ckeditor5.Essentials, ckeditor5.Paragraph, ckeditor5.Heading,
                ckeditor5.Bold, ckeditor5.Italic, ckeditor5.Underline, ckeditor5.Strikethrough,
                ckeditor5.Alignment, ckeditor5.FontColor, ckeditor5.FontBackgroundColor,
                ckeditor5.FontSize, ckeditor5.FontFamily, ckeditor5.Highlight,
                ckeditor5.Link, ckeditor5.List, ckeditor5.TodoList,
                ckeditor5.Indent, ckeditor5.IndentBlock, ckeditor5.BlockQuote, ckeditor5.CodeBlock,
                ckeditor5.Undo
            ] : [];

            this.ckeditorAnnouncementInstance = await ClassicEditor.create(editorEl, {
                plugins: plugins,
                toolbar: {
                    items: [
                        'heading', '|',
                        'bold', 'italic', 'underline', 'strikethrough', 'highlight', '|',
                        'fontSize', 'fontFamily', 'fontColor', 'fontBackgroundColor', '|',
                        'alignment', 'link', 'bulletedList', 'numberedList', 'outdent', 'indent', '|',
                        'blockQuote', '|',
                        'undo', 'redo'
                    ],
                    shouldNotGroupWhenFull: true
                },
                placeholder: 'Tulis aturan atau pengumuman warnet di sini...',
                fontSize: {
                    options: [10, 12, 14, 'default', 18, 20, 24, 28, 32, 36, 48, 64],
                    supportAllValues: true
                },
                fontFamily: {
                    options: [
                        'default',
                        'Space Grotesk, sans-serif',
                        'Inter, sans-serif',
                        'Roboto, sans-serif',
                        'Arial, Helvetica, sans-serif',
                        'Courier New, Courier, monospace',
                        'Impact, sans-serif'
                    ],
                    supportAllValues: true
                }
            });

            const initialVal = document.getElementById('warnet-announcement-input')?.value || '';
            if (initialVal && this.ckeditorAnnouncementInstance) {
                this.ckeditorAnnouncementInstance.setData(initialVal);
            }

            // Batasi tinggi editable CKEditor agar internal scrollbar aktif (ukuran diatur responsif via CSS media queries)
            const editableEl = this.ckeditorAnnouncementInstance?.ui?.view?.editable?.element;
            if (editableEl) {
                editableEl.style.overflowY = 'auto';
            }
        } catch (e) {
            console.error('Gagal inisialisasi CKEditor di Settings:', e);
        }
    },
    async _runSaveButton(buttonId, task) {
        const btn = document.getElementById(buttonId);
        const original = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-[11px]"></i><span>Menyimpan...</span>';
        }
        try {
            return await task();
        } finally {
            if (btn) {
                setTimeout(() => {
                    btn.disabled = false;
                    btn.innerHTML = original;
                }, 400);
            }
        }
    },

    async saveAutoShutdown() {
        const rawVal = document.getElementById('shutdown-timer')?.value;
        const val = parseInt(rawVal, 10);
        if (isNaN(val) || val < 30 || val > 600) {
            Toast.error('Timer auto-shutdown harus antara 30 s/d 600 detik (10 menit)');
            return;
        }
        await this._runSaveButton('btn-save-shutdown', async () => {
            try {
                await API.settings.updateAutoShutdown(val);
                Toast.success('Pengaturan auto-shutdown disimpan');
            } catch (err) {
                Toast.error('Gagal menyimpan: ' + err.message);
            }
        });
    },

    switchGeneralMobileView(view) {
        const colOp = document.getElementById('general-col-operasional');
        const colSec = document.getElementById('general-col-keamanan');
        const pillOp = document.getElementById('general-mobile-pill-operasional');
        const pillSec = document.getElementById('general-mobile-pill-keamanan');

        if (!colOp || !colSec) return;

        if (view === 'keamanan') {
            colOp.classList.add('hidden');
            colSec.classList.remove('hidden');

            if (pillOp && pillSec) {
                pillOp.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
                pillSec.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
        } else {
            colOp.classList.remove('hidden');
            colSec.classList.add('hidden');

            if (pillOp && pillSec) {
                pillOp.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
                pillSec.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        }
    },

    switchDbCleanupMobileView(view) {
        const colAct = document.getElementById('db-col-action');
        const colSafe = document.getElementById('db-col-safety');
        const pillAct = document.getElementById('db-mobile-pill-action');
        const pillSafe = document.getElementById('db-mobile-pill-safety');

        if (!colAct || !colSafe) return;

        if (view === 'safety') {
            colAct.classList.add('hidden');
            colSafe.classList.remove('hidden');

            if (pillAct && pillSafe) {
                pillAct.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
                pillSafe.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
        } else {
            colAct.classList.remove('hidden');
            colSafe.classList.add('hidden');

            if (pillAct && pillSafe) {
                pillAct.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
                pillSafe.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        }
    },

    toggleApiKeyVisibility() {
        const input = document.getElementById('client-apikey-input');
        const icon = document.querySelector('#btn-toggle-apikey-eye i');
        if (!input) return;

        if (input.type === 'password') {
            input.type = 'text';
            if (icon) {
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            }
        } else {
            input.type = 'password';
            if (icon) {
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        }
    },

    async copyClientApiKey() {
        const input = document.getElementById('client-apikey-input');
        if (!input || !input.value) {
            Toast.error('API Key kosong, tidak ada yang dapat disalin');
            return;
        }
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(input.value);
            } else {
                input.select();
                document.execCommand('copy');
            }
            Toast.success('API Key berhasil disalin ke clipboard');
        } catch (err) {
            Toast.error('Gagal menyalin API Key: ' + err.message);
        }
    },

    selectPollingInterval(val, autoSave = false) {
        val = parseInt(val, 10);
        if (![1, 5, 10].includes(val)) {
            val = 5;
        }
        this.selectedPollingInterval = val;
        [1, 5, 10].forEach(opt => {
            const btn = document.getElementById(`polling-interval-btn-${opt}`);
            if (!btn) return;
            const indicator = btn.querySelector('.polling-indicator');
            if (opt === val) {
                btn.classList.add('border-emerald-500/80', 'bg-emerald-950/20', 'ring-1', 'ring-emerald-500/50');
                btn.classList.remove('border-[#222]', 'bg-[#080808]');
                if (indicator) {
                    indicator.classList.add('bg-emerald-400', 'shadow-[0_0_8px_rgba(52,211,153,0.8)]');
                    indicator.classList.remove('bg-neutral-600');
                }
            } else {
                btn.classList.remove('border-emerald-500/80', 'bg-emerald-950/20', 'ring-1', 'ring-emerald-500/50');
                btn.classList.add('border-[#222]', 'bg-[#080808]');
                if (indicator) {
                    indicator.classList.remove('bg-emerald-400', 'shadow-[0_0_8px_rgba(52,211,153,0.8)]');
                    indicator.classList.add('bg-neutral-600');
                }
            }
        });

        if (autoSave === true) {
            this.saveClientPollingInterval();
        }
    },

    async saveClientPollingInterval() {
        const val = this.selectedPollingInterval || 5;
        if (![1, 5, 10].includes(val)) {
            Toast.error('Interval polling client hanya boleh bernilai 1, 5, atau 10 detik');
            return;
        }
        try {
            await API.settings.updateClientPollingInterval(val);
            Toast.success(`Interval polling client berhasil disetel ke ${val} detik`);
        } catch (err) {
            Toast.error('Gagal menyimpan interval polling: ' + err.message);
        }
    },

    async saveUninstallToken() {
        const val = document.getElementById('uninstall-token-input').value;
        await this._runSaveButton('btn-save-uninstall-token', async () => {
            try {
                await API.request('/api/v1/kasir/settings/uninstall_token', {
                    method: 'PUT',
                    body: JSON.stringify({ value: val })
                });
                Toast.success('Token uninstall client disimpan');
            } catch (err) {
                Toast.error('Gagal menyimpan token: ' + err.message);
            }
        });
    },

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
                    <button type="button" data-method="${Utils.escapeHtml(p)}"  data-on-click="Settings.addPaymentMethod" data-on-click-args='${JSON.stringify([this.dataset.method]).split("'").join("&#39;")}'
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

    confirmRemovePaymentMethod(index) {
        if (!this.currentPaymentMethods || !this.currentPaymentMethods[index]) return;

        const target = this.currentPaymentMethods[index];
        if (target.toLowerCase() === 'tunai') {
            Toast.error('Metode Tunai adalah metode dasar dan tidak dapat dihapus');
            return;
        }

        const icon = target.toLowerCase().includes('qris') ? 'fa-qrcode text-amber-400' :
                     target.toLowerCase().includes('bank') ? 'fa-building-columns text-blue-400' :
                     'fa-wallet text-indigo-400';

        const modalHtml = `
            <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded p-5 max-w-md w-[calc(100%-2rem)] mx-auto shadow-2xl flex flex-col space-y-4">
                <!-- Header -->
                <div class="flex items-center justify-between pb-3 border-b border-[#1c1c1c]">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-triangle-exclamation text-red-400 text-sm"></i>
                        </div>
                        <h3 class="text-xs sm:text-sm font-bold text-neutral-200 uppercase tracking-wider">
                            Konfirmasi Hapus Metode
                        </h3>
                    </div>
                    <button type="button"  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-neutral-300 text-lg leading-none transition-colors">&times;</button>
                </div>

                <!-- Body / Target Method Badge -->
                <div class="space-y-3">
                    <p class="text-xs text-neutral-400">
                        Apakah Anda yakin ingin menghapus metode pembayaran berikut?
                    </p>

                    <div class="flex items-center gap-2 px-3 py-2 bg-[#121212] border border-[#222] rounded-md">
                        <i class="fa-solid ${icon} text-base shrink-0"></i>
                        <span class="text-xs sm:text-sm font-bold text-neutral-100 tracking-wide">${target}</span>
                    </div>

                    <!-- Warning Points -->
                    <div class="p-2.5 bg-amber-500/10 border border-amber-500/25 rounded space-y-1.5">
                        <div class="flex items-start gap-2">
                            <i class="fa-solid fa-ban text-amber-400 text-xs mt-0.5 shrink-0"></i>
                            <p class="text-[11px] text-amber-200/90 leading-tight">
                                <strong class="text-amber-300">Transaksi Baru:</strong> Metode ini tidak akan lagi muncul sebagai opsi pilihan di Kasir, POS, Refill, dan Kiosk.
                            </p>
                        </div>
                        <div class="flex items-start gap-2">
                            <i class="fa-solid fa-shield-halved text-emerald-400 text-xs mt-0.5 shrink-0"></i>
                            <p class="text-[11px] text-emerald-200/90 leading-tight">
                                <strong class="text-emerald-300">Riwayat Transaksi Aman:</strong> Transaksi lama yang pernah dibayar memakai metode ini <strong class="underline decoration-emerald-500/50">TIDAK akan menjadi null</strong> dan laporan keuangan tetap akurat.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Footer Actions -->
                <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#1c1c1c]">
                    <button type="button" id="modal-cancel-delete-method"  data-on-click="Modal.closeModal"
                        class="px-3.5 py-2 bg-[#171717] hover:bg-[#222] border border-[#262626] text-neutral-200 text-xs font-bold rounded transition-colors focus:ring-1 focus:ring-neutral-400">
                        Batal
                    </button>
                    <button type="button" id="modal-confirm-delete-method"  data-on-click="Settings.removePaymentMethod" data-on-click-args='${JSON.stringify([index]).split("'").join("&#39;")}'
                        class="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded transition-colors flex items-center gap-1.5 shadow-sm active:scale-95">
                        <i class="fa-solid fa-trash-can text-[11px]"></i>
                        <span>Hapus Metode</span>
                    </button>
                </div>
            </div>`;

        Modal.show(modalHtml);

        // Autofocus tombol Batal untuk proteksi accidental enter
        setTimeout(() => {
            const cancelBtn = document.getElementById('modal-cancel-delete-method');
            if (cancelBtn) cancelBtn.focus();
        }, 50);
    },

    async addPaymentMethod(val = null) {
        let cleanVal = '';
        if (typeof val === 'string' && val.trim()) {
            cleanVal = val.trim();
        } else {
            const inputEl = document.getElementById('new-payment-method-input');
            cleanVal = inputEl ? inputEl.value.trim() : '';
        }

        if (!cleanVal) {
            Toast.error('Ketik nama metode pembayaran yang ingin ditambahkan');
            return;
        }

        if (cleanVal.length > 50) {
            Toast.error('Nama metode pembayaran maksimal 50 karakter');
            return;
        }

        if (!this.currentPaymentMethods) this.currentPaymentMethods = [];

        // Validasi: pastikan metode yang ditambahkan adalah non-tunai/digital
        const lowerVal = cleanVal.toLowerCase();
        if (lowerVal !== 'tunai' && (lowerVal.includes('tunai') || lowerVal.includes('cash'))) {
            Toast.warning("Uang fisik/cash sudah otomatis dikelola oleh sistem sebagai 'Tunai'. Tambahkan hanya metode pembayaran digital/non-tunai (contoh: QRIS, Transfer Bank, DANA, EDC).");
            return;
        }

        // Cek duplikat (case insensitive)
        const exists = this.currentPaymentMethods.some(m => m.toLowerCase() === cleanVal.toLowerCase());
        if (exists) {
            Toast.error(`Metode "${cleanVal}" sudah ada`);
            return;
        }

        this.currentPaymentMethods.push(cleanVal);

        const inputEl = document.getElementById('new-payment-method-input');
        if (inputEl) inputEl.value = '';

        this.renderPaymentMethods();
        await this.savePaymentMethods();
    },

    async removePaymentMethod(index) {
        if (!this.currentPaymentMethods || !this.currentPaymentMethods[index]) return;

        const target = this.currentPaymentMethods[index];
        if (target.toLowerCase() === 'tunai') {
            Toast.error('Metode Tunai adalah metode dasar dan tidak dapat dihapus');
            return;
        }

        // Close modal if open
        if (typeof Modal !== 'undefined' && Modal.closeModal) {
            Modal.closeModal();
        }

        this.currentPaymentMethods.splice(index, 1);
        this.renderPaymentMethods();
        await this.savePaymentMethods(true);
        Toast.success(`Metode "${target}" berhasil dihapus`);
    },

    switchPaymentMobileView(view) {
        const colMethods = document.getElementById('payment-col-methods');
        const colQris = document.getElementById('payment-col-qris');
        const pillMethods = document.getElementById('payment-mobile-pill-methods');
        const pillQris = document.getElementById('payment-mobile-pill-qris');

        if (!colMethods || !colQris) return;

        if (view === 'qris') {
            colMethods.classList.add('hidden');
            colQris.classList.remove('hidden');

            if (pillMethods && pillQris) {
                pillMethods.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
                pillQris.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
        } else {
            colMethods.classList.remove('hidden');
            colQris.classList.add('hidden');

            if (pillMethods && pillQris) {
                pillMethods.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
                pillQris.className = 'flex-1 py-1.5 px-3 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        }
    },

    async saveClientApiKey() {
        const val = document.getElementById('client-apikey-input').value;
        const cleanVal = (val || '').trim();
        if (!cleanVal) {
            Toast.error('API Key tidak boleh kosong');
            return;
        }
        if (cleanVal.length < 4 || cleanVal.length > 128) {
            Toast.error('Client API Key minimal 4 karakter dan maksimal 128 karakter');
            return;
        }
        await this._runSaveButton('btn-save-apikey', async () => {
            try {
                await API.request('/api/v1/kasir/settings/apikey', {
                    method: 'PUT',
                    body: JSON.stringify({ value: cleanVal })
                });
                Toast.success('API Key berhasil disimpan ke .env server');
            } catch (err) {
                Toast.error('Gagal menyimpan API Key: ' + err.message);
            }
        });
    },

};

window.SettingsGeneral = SettingsGeneral;
