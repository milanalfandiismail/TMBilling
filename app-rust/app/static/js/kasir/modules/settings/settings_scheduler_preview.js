// app/static/js/kasir/modules/settings/settings_scheduler_preview.js
(function () {
    window.__TM_SettingsSchedulerParts = window.__TM_SettingsSchedulerParts || {};
    window.__TM_SettingsSchedulerParts.preview = {
    _updateSchedulerPreview() {
        const bVal = document.getElementById('scheduler-backup-value')?.value || '1';
        const bUnit = document.getElementById('scheduler-backup-unit')?.value || 'hari';
        const cVal = document.getElementById('scheduler-cleanup-value')?.value || '30';
        const cUnit = document.getElementById('scheduler-cleanup-unit')?.value || 'hari';
        const sEnabled = !!document.getElementById('scheduler-screenshot-enabled')?.checked;
        const sVal = document.getElementById('scheduler-screenshot-value')?.value || '60';
        const sUnit = document.getElementById('scheduler-screenshot-unit')?.value || 'detik';

        // Update Text Previews
        const bPrev = document.getElementById('scheduler-backup-preview');
        if (bPrev) {
            bPrev.innerHTML = `Backup otomatis setiap <strong class="text-neutral-200">${Utils.escapeHtml(String(bVal))} ${Utils.escapeHtml(this._capitalize(bUnit))}</strong>.`;
        }

        const cPrev = document.getElementById('scheduler-cleanup-preview');
        if (cPrev) {
            cPrev.innerHTML = `Hapus log lebih dari <strong class="text-neutral-200">${Utils.escapeHtml(String(cVal))} ${Utils.escapeHtml(this._capitalize(cUnit))}</strong>.`;
        }

        // Toggle Screenshot Status & Controls
        const sStatus = document.getElementById('scheduler-screenshot-status');
        if (sStatus) {
            sStatus.textContent = sEnabled ? 'Aktif' : 'Nonaktif';
            sStatus.className = sEnabled 
                ? 'px-1.5 py-0.2 rounded text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm font-mono font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                : 'px-1.5 py-0.2 rounded text-[9px] sm:text-[10px] xl:text-xs 2xl:text-sm font-mono font-semibold bg-neutral-900 text-neutral-500 border border-neutral-800';
        }

        const sValEl = document.getElementById('scheduler-screenshot-value');
        const sUnitEl = document.getElementById('scheduler-screenshot-unit');
        if (sValEl) sValEl.disabled = !sEnabled;
        if (sUnitEl) sUnitEl.disabled = !sEnabled;

        const sCfg = document.getElementById('scheduler-screenshot-config');
        if (sCfg) {
            if (sEnabled) {
                sCfg.classList.remove('opacity-50', 'pointer-events-none');
            } else {
                sCfg.classList.add('opacity-50', 'pointer-events-none');
            }
        }

        const sPrev = document.getElementById('scheduler-screenshot-preview');
        if (sPrev) {
            if (sEnabled) {
                sPrev.innerHTML = `Screenshot otomatis setiap <strong class="text-neutral-200">${Utils.escapeHtml(String(sVal))} ${Utils.escapeHtml(this._capitalize(sUnit))}</strong>.`;
            } else {
                sPrev.innerHTML = `Screenshot otomatis setiap <strong class="text-neutral-200">${Utils.escapeHtml(String(sVal))} ${Utils.escapeHtml(this._capitalize(sUnit))}</strong> <span class="text-neutral-500">(Nonaktif)</span>.`;
            }
        }

        // Highlight preset pills
        this._highlightPills('scheduler-backup-pills', bVal, bUnit);
        this._highlightPills('scheduler-cleanup-pills', cVal, cUnit);
        this._highlightPills('scheduler-screenshot-pills', sVal, sUnit);
    }
    };
})();
