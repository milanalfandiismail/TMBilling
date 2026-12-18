// app/static/js/kasir/modules/settings/settings_general_actions.js
(function () {
    window.__TM_SettingsGeneralParts = window.__TM_SettingsGeneralParts || {};
    window.__TM_SettingsGeneralParts.actions = {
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
})();
