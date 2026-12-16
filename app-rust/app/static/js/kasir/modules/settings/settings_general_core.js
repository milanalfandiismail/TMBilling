// app/static/js/kasir/modules/settings/settings_general_core.js
(function () {
    window.__TM_SettingsGeneralParts = window.__TM_SettingsGeneralParts || {};
    window.__TM_SettingsGeneralParts.core = {
    selectedPollingInterval: 5,
    ckeditorAnnouncementInstance: null,
    currentPaymentMethods: ['Tunai', 'QRIS', 'Transfer Bank'],
    paymentPresets: ['QRIS', 'Transfer Bank', 'DANA', 'GoPay', 'OVO', 'ShopeePay'],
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
    };
})();
