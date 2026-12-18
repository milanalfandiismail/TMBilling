// app/static/js/kasir/modules/settings/settings_scheduler_presets.js
(function () {
    window.__TM_SettingsSchedulerParts = window.__TM_SettingsSchedulerParts || {};
    window.__TM_SettingsSchedulerParts.presets = {
    _capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    },

    switchSchedulerMobileView(view) {
        const colBackup = document.getElementById('sched-col-backup');
        const colCleanup = document.getElementById('sched-col-cleanup');
        const colScreenshot = document.getElementById('sched-col-screenshot');

        const pillBackup = document.getElementById('sched-mobile-pill-backup');
        const pillCleanup = document.getElementById('sched-mobile-pill-cleanup');
        const pillScreenshot = document.getElementById('sched-mobile-pill-screenshot');

        if (!colBackup || !colCleanup || !colScreenshot) return;

        colBackup.classList.add('hidden');
        colCleanup.classList.add('hidden');
        colScreenshot.classList.add('hidden');

        const activeClass = 'flex-1 py-1.5 px-2 text-[10px] sm:text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1 bg-neutral-200 text-black shadow-sm';
        const inactiveClass = 'flex-1 py-1.5 px-2 text-[10px] sm:text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1 text-neutral-400 hover:text-neutral-200';

        if (pillBackup) pillBackup.className = inactiveClass;
        if (pillCleanup) pillCleanup.className = inactiveClass;
        if (pillScreenshot) pillScreenshot.className = inactiveClass;

        if (view === 'cleanup') {
            colCleanup.classList.remove('hidden');
            if (pillCleanup) pillCleanup.className = activeClass;
        } else if (view === 'screenshot') {
            colScreenshot.classList.remove('hidden');
            if (pillScreenshot) pillScreenshot.className = activeClass;
        } else {
            colBackup.classList.remove('hidden');
            if (pillBackup) pillBackup.className = activeClass;
        }
    },


    _highlightPills(containerId, activeVal, activeUnit) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const pills = container.querySelectorAll('button');
        pills.forEach(pill => {
            const pVal = pill.getAttribute('data-val');
            const pUnit = pill.getAttribute('data-unit');
            const isActive = String(pVal) === String(activeVal) && String(pUnit) === String(activeUnit);

            if (isActive) {
                pill.className = pill.className
                    .replace(/bg-\[#141414\]/g, '')
                    .replace(/text-neutral-400/g, '')
                    .replace(/border-\[#222\]/g, '')
                    .replace(/hover:bg-\[#1a1a1a\]/g, '')
                    .trim();
                if (!pill.classList.contains('bg-neutral-200')) {
                    pill.classList.add('bg-neutral-200', 'text-black', 'border-neutral-200', 'font-bold');
                }
            } else {
                pill.classList.remove('bg-neutral-200', 'text-black', 'border-neutral-200', 'font-bold');
                if (!pill.classList.contains('text-neutral-400')) {
                    pill.classList.add('bg-[#141414]', 'text-neutral-400', 'border-[#222]', 'hover:bg-[#1a1a1a]', 'font-medium');
                }
            }
        });
    },

    setBackupPreset(val, unit) {
        const vInput = document.getElementById('scheduler-backup-value');
        const uInput = document.getElementById('scheduler-backup-unit');
        if (vInput) vInput.value = val;
        if (uInput) uInput.value = unit;
        this._updateSchedulerPreview();
    },

    setCleanupPreset(val, unit) {
        const vInput = document.getElementById('scheduler-cleanup-value');
        const uInput = document.getElementById('scheduler-cleanup-unit');
        if (vInput) vInput.value = val;
        if (uInput) uInput.value = unit;
        this._updateSchedulerPreview();
    },

    setScreenshotPreset(val, unit) {
        const vInput = document.getElementById('scheduler-screenshot-value');
        const uInput = document.getElementById('scheduler-screenshot-unit');
        if (vInput) vInput.value = val;
        if (uInput) uInput.value = unit;
        this._updateSchedulerPreview();
    }
    };
})();
