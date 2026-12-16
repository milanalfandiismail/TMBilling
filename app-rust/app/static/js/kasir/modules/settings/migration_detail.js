// app/static/js/kasir/modules/settings/migration_detail.js
(function () {
  const ns = window.__TM_SettingsMigration = window.__TM_SettingsMigration || {};

  ns.showDetail = function (self, revision) {
        const item = self._historyList.find(h => String(h.revision) === String(revision));
        if (!item) return;

        self._activeDetailRevision = item.revision;

        const revEl = document.getElementById('modal-mig-revision');
        const downEl = document.getElementById('modal-mig-down');
        const statusEl = document.getElementById('modal-mig-status');
        const descEl = document.getElementById('modal-mig-desc');
        const modal = document.getElementById('modal-migration-detail');

        if (revEl) revEl.textContent = item.revision || '-';
        if (downEl) downEl.textContent = item.down_revision || '-';

        if (statusEl) {
            if (item.is_head && item.is_current) {
                statusEl.innerHTML = '<span class="px-2 py-0.5 rounded font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">⬆ HEAD / Aktif</span>';
            } else if (item.is_head) {
                statusEl.innerHTML = '<span class="px-2 py-0.5 rounded font-bold bg-amber-950 text-amber-400 border border-amber-800">⬆ HEAD</span>';
            } else if (item.is_current) {
                statusEl.innerHTML = '<span class="px-2 py-0.5 rounded font-bold bg-blue-950 text-blue-400 border border-blue-800">◉ Aktif</span>';
            } else {
                statusEl.innerHTML = '<span class="text-neutral-500 font-mono">—</span>';
            }
        }

        if (descEl) {
            descEl.textContent = item.description || '(Tidak ada deskripsi pembaruan)';
        }

        if (modal) {
            modal.classList.remove('hidden');
        }
  };

  ns.closeDetail = function (self) {
        const modal = document.getElementById('modal-migration-detail');
        if (modal) modal.classList.add('hidden');
        self._activeDetailRevision = null;
  };

  ns.copyRevision = async function (self) {
        if (!self._activeDetailRevision) return;
        try {
            await navigator.clipboard.writeText(self._activeDetailRevision);
            const btn = document.getElementById('btn-copy-revision');
            if (btn) {
                const orig = btn.innerHTML;
                btn.innerHTML = `<svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg><span class="text-emerald-400">Tersalin!</span>`;
                setTimeout(() => {
                    btn.innerHTML = orig;
                }, 1500);
            }
            if (typeof Toast !== 'undefined') Toast.success('ID Revisi berhasil disalin!');
        } catch (_) {
            if (typeof Toast !== 'undefined') Toast.info(`Revisi: ${self._activeDetailRevision}`);
        }
  };

  ns.switchMobileView = function (self, view) {
        self._mobileView = view;
        const colStatus = document.getElementById('migration-col-status');
        const colHistory = document.getElementById('migration-col-history');
        const pillStatus = document.getElementById('migration-pill-status');
        const pillHistory = document.getElementById('migration-pill-history');

        if (window.innerWidth >= 768) {
            if (colStatus) colStatus.classList.remove('hidden');
            if (colHistory) colHistory.classList.remove('hidden');
            return;
        }

        if (view === 'status') {
            if (colStatus) colStatus.classList.remove('hidden');
            if (colHistory) colHistory.classList.add('hidden');

            if (pillStatus) {
                pillStatus.className = 'flex-1 py-1.5 px-3 text-[11px] font-bold rounded transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
            if (pillHistory) {
                pillHistory.className = 'flex-1 py-1.5 px-3 text-[11px] font-bold rounded transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        } else {
            if (colStatus) colStatus.classList.add('hidden');
            if (colHistory) colHistory.classList.remove('hidden');

            if (pillHistory) {
                pillHistory.className = 'flex-1 py-1.5 px-3 text-[11px] font-bold rounded transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm';
            }
            if (pillStatus) {
                pillStatus.className = 'flex-1 py-1.5 px-3 text-[11px] font-bold rounded transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200';
            }
        }
  };
})();
