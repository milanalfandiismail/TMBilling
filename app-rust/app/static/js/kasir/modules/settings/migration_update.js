// app/static/js/kasir/modules/settings/migration_update.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns.checkGitHubUpdate = async function (self) {
        const btn = document.getElementById('btn-check-github');
        const btnText = document.getElementById('btn-check-github-text');
        const badge = document.getElementById('migration-github-badge');
        const infoBox = document.getElementById('migration-github-info');
        const startBtn = document.getElementById('btn-start-github-update');
        const origText = btnText ? btnText.textContent : 'Cek Pembaruan GitHub';

        if (btn) btn.disabled = true;
        if (btnText) btnText.textContent = 'Memeriksa GitHub...';

        try {
            const data = await API.request('/api/v1/kasir/settings/migration/check_github');
            if (data && data.success) {
                self._latestRelease = data;

                if (data.is_newer) {
                    if (badge) {
                        badge.textContent = `🚀 Versi ${data.latest_version} Tersedia!`;
                        badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                    }
                    if (infoBox) {
                        infoBox.classList.remove('hidden');
                        const tagEl = document.getElementById('github-release-tag');
                        const nameEl = document.getElementById('github-release-name');
                        const sizeEl = document.getElementById('github-release-size');
                        if (tagEl) tagEl.textContent = data.latest_version;
                        if (nameEl) nameEl.textContent = data.release_name || data.latest_version;
                        if (sizeEl) sizeEl.textContent = `${(data.asset_size / 1024 / 1024).toFixed(2)} MB`;
                    }
                    if (startBtn) startBtn.classList.remove('hidden');
                    if (typeof Toast !== 'undefined') Toast.success(`Rilis baru ditemukan: ${data.latest_version}`);
                } else {
                    if (badge) {
                        badge.textContent = '✅ Versi Terbaru';
                        badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-neutral-800 text-neutral-300 border border-neutral-700';
                    }
                    if (infoBox) infoBox.classList.add('hidden');
                    if (startBtn) startBtn.classList.add('hidden');
                    if (typeof Toast !== 'undefined') Toast.info(`Sistem Anda (${data.current_version}) sudah merupakan versi terbaru.`);
                }
            } else {
                throw new Error(data?.error || 'Gagal memeriksa GitHub');
            }
        } catch (err) {
            console.error('[Migration] GitHub check error:', err);
            if (typeof Toast !== 'undefined') Toast.error(err.message || 'Gagal mengecek GitHub');
            if (badge) {
                badge.textContent = 'Gagal Cek';
                badge.className = 'px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold font-mono bg-red-500/20 text-red-400 border border-red-500/30';
            }
        } finally {
            if (btn) btn.disabled = false;
            if (btnText) btnText.textContent = origText;
        }
  };

  ns.openConfirmModal = function (self) {
        if (!self._latestRelease) return;
        const modal = document.getElementById('modal-github-confirm');
        const verSub = document.getElementById('confirm-version-subtitle');
        const notesEl = document.getElementById('confirm-release-notes');
        const warnBox = document.getElementById('confirm-active-session-warning');
        const pcCountEl = document.getElementById('confirm-active-pc-count');

        if (verSub) verSub.textContent = `Versi Saat Ini: ${self._latestRelease.current_version} ➔ Versi Baru: ${self._latestRelease.latest_version}`;
        if (notesEl) notesEl.textContent = self._latestRelease.release_notes || '(Tidak ada catatan rilis)';

        if (self._latestRelease.active_sessions_count > 0) {
            if (warnBox) warnBox.classList.remove('hidden');
            if (pcCountEl) pcCountEl.textContent = `${self._latestRelease.active_sessions_count} PC`;
        } else {
            if (warnBox) warnBox.classList.add('hidden');
        }

        if (modal) modal.classList.remove('hidden');
  };

  ns.closeConfirmModal = function (self) {
        const modal = document.getElementById('modal-github-confirm');
        if (modal) modal.classList.add('hidden');
  };

  ns.executeGitHubUpdate = async function (self) {
        self.closeConfirmModal();
        await self._runStepperAndUpdate('/api/v1/kasir/settings/migration/update_github', {
            asset_url: self._latestRelease?.asset_url
        }, false);
  };

  ns.uploadUpdate = async function (self) {
        if (!self._selectedFile) {
            if (typeof Toast !== 'undefined') Toast.error('Pilih file ZIP terlebih dahulu');
            return;
        }
        if (!self._selectedFile.name.match(/\.zip$/i)) {
            if (typeof Toast !== 'undefined') Toast.error('Hanya file .zip yang didukung');
            return;
        }

        const formData = new FormData();
        formData.append('update_file', self._selectedFile);

        await self._runStepperAndUpdate('/api/v1/kasir/settings/migration/upload', formData, true);
  };
})();
