(function () {
    window.__TM_HardwareCheckerParts = window.__TM_HardwareCheckerParts || {};
    const core = {
    isLoading: false,
    _cachedData: [],
    filterGroup: 'all',

    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    getNicSpeedBadge(nicSpeed) {
        if (!nicSpeed || nicSpeed === '--' || nicSpeed === 'Unknown') {
            return '<span class="text-neutral-600 font-mono text-xs whitespace-nowrap">-</span>';
        }
        const str = String(nicSpeed).replace(/\s+/g, ' ').trim();
        const lower = str.toLowerCase();
        
        let isGigabitOrMore = false;
        const nums = (lower.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => !isNaN(n));
        const val = nums.length ? Math.max(...nums) : NaN;
        if (lower.includes('gbps')) {
            isGigabitOrMore = !isNaN(val) && val >= 1.0;
        } else if (lower.includes('mbps')) {
            isGigabitOrMore = !isNaN(val) && val >= 1000.0;
        }

        const displayText = isGigabitOrMore ? '1 Gbps' : str;

        if (isGigabitOrMore) {
            return `<span class="px-1.5 sm:px-2 py-0.5 rounded border border-[#262626] bg-[#121212] text-neutral-300 font-mono font-bold text-[10px] sm:text-[11px] xl:text-xs whitespace-nowrap inline-flex items-center justify-center shrink-0"><span class="sm:hidden">1G</span><span class="hidden sm:inline">1 Gbps</span></span>`;
        } else {
            return `<span class="px-1.5 sm:px-2 py-0.5 rounded border border-red-950 bg-red-950/40 text-red-400 font-mono font-bold text-[10px] sm:text-[11px] xl:text-xs whitespace-nowrap inline-flex items-center justify-center shrink-0" title="Kecepatan LAN di bawah 1 Gbps">${this.escapeHtml(displayText)}</span>`;
        }
    },

    refreshLive() {
        if (typeof App !== 'undefined' && App.currentTab !== 'hardware_checker') return;
        return this.load(false, true);
    },
    };
    window.__TM_HardwareCheckerParts.core = core;
})();
