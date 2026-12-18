// app/static/js/kasir/modules/settings/migration_stepper.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns._runStepperAndUpdate = async function (self, endpoint, payload, isFormData) {
        const stepperModal = document.getElementById('modal-update-stepper');
        if (stepperModal) stepperModal.classList.remove('hidden');

        const setStep = (num, state) => {
            const item = document.getElementById(`step-item-${num}`);
            const dot = document.getElementById(`step-dot-${num}`);
            if (!item || !dot) return;

            if (state === 'active') {
                item.className = 'flex items-center gap-2.5 text-emerald-400 font-bold';
                dot.className = 'w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500 flex items-center justify-center text-[10px] font-mono shrink-0';
                dot.textContent = String(num);
            } else if (state === 'done') {
                item.className = 'flex items-center gap-2.5 text-neutral-300';
                dot.className = 'w-5 h-5 rounded-full bg-emerald-500 text-black border border-emerald-500 flex items-center justify-center text-[10px] font-bold shrink-0';
                dot.textContent = '✓';
            } else {
                item.className = 'flex items-center gap-2.5 text-neutral-500';
                dot.className = 'w-5 h-5 rounded-full bg-[#171717] border border-[#222] flex items-center justify-center text-[10px] font-mono shrink-0 text-neutral-500';
                dot.textContent = String(num);
            }
        };

        setStep(1, 'active');
        setStep(2, 'pending');
        setStep(3, 'pending');
        setStep(4, 'pending');

        try {
            let res;
            if (isFormData) {
                const csrfToken = API.csrfToken();
                const fetchRes = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'X-CSRFToken': csrfToken },
                    body: payload
                });
                res = await fetchRes.json();
            } else {
                res = await API.request(endpoint, {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
            }

            if (!res || (!res.success && !res.message)) {
                throw new Error(res?.error || 'Gagal memulai pembaruan');
            }

            // Step 1 Selesai
            setStep(1, 'done');
            setStep(2, 'done');
            setStep(3, 'active');

            const titleEl = document.getElementById('stepper-title');
            const subEl = document.getElementById('stepper-subtitle');
            if (titleEl) titleEl.textContent = 'Server Sedang Diperbarui...';
            if (subEl) subEl.textContent = 'Runner mandiri sedang mengekstrak berkas & migrasi database.';

            // Mulai polling reconnect server
            setTimeout(() => {
                setStep(3, 'done');
                setStep(4, 'active');
                if (titleEl) titleEl.textContent = 'Menghubungkan ke Server Baru...';
                if (subEl) subEl.textContent = 'Menunggu proses start server baru selesai...';

                let attempts = 0;
                const maxAttempts = 50; // Max ~75 detik
                const pollInterval = setInterval(async () => {
                    attempts++;
                    try {
                        const checkRes = await fetch('/api/v1/kasir/auth/check', { cache: 'no-store' });
                        if (checkRes.ok) {
                            clearInterval(pollInterval);
                            setStep(4, 'done');

                            const spinner = document.getElementById('stepper-main-spinner');
                            const successIcon = document.getElementById('stepper-main-success');
                            if (spinner) spinner.classList.add('hidden');
                            if (successIcon) successIcon.classList.remove('hidden');

                            if (titleEl) titleEl.textContent = '🎉 PEMBARUAN BERHASIL!';
                            if (subEl) subEl.textContent = 'Memuat ulang dashboard kasir...';

                            setTimeout(() => {
                                window.location.reload();
                            }, 1200);
                        }
                    } catch (_) {
                        // Masih proses restart, abaikan error network
                    }

                    if (attempts >= maxAttempts) {
                        clearInterval(pollInterval);
                        if (titleEl) titleEl.textContent = 'Waktu Tunggu Habis';
                        if (subEl) subEl.textContent = 'Server belum merespons. Silakan segarkan halaman manual.';
                    }
                }, 1500);
            }, 3000);

        } catch (err) {
            console.error('[Migration] Update failed:', err);
            if (stepperModal) stepperModal.classList.add('hidden');
            if (typeof Toast !== 'undefined') Toast.error(err.message || 'Gagal memulai pembaruan');
        }
  };
})();
