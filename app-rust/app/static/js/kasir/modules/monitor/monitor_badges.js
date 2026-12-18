(function () {
    window.__TM_MonitorParts = window.__TM_MonitorParts || {};
    Object.assign(window.__TM_MonitorParts, {
    getCpuTempBadge(temp) {
        if (!temp || temp === 0) return `<span class="text-neutral-600 font-mono text-[8px] sm:text-xs xl:text-sm inline-block min-w-[28px] sm:min-w-[54px] text-center">-</span>`;
        return `<span class="px-0.5 sm:px-2 py-0.2 sm:py-0.5 rounded border border-cyan-800/60 bg-cyan-950/60 text-cyan-300 font-mono font-bold text-[8px] sm:text-xs xl:text-sm inline-block min-w-[28px] sm:min-w-[54px] text-center">${temp}°C</span>`;
    },

    getGpuTempBadge(temp) {
        if (!temp || temp === 0) return `<span class="text-neutral-600 font-mono text-[8px] sm:text-xs xl:text-sm inline-block min-w-[28px] sm:min-w-[54px] text-center">-</span>`;
        return `<span class="px-0.5 sm:px-2 py-0.2 sm:py-0.5 rounded border border-amber-800/60 bg-amber-950/60 text-amber-300 font-mono font-bold text-[8px] sm:text-xs xl:text-sm inline-block min-w-[28px] sm:min-w-[54px] text-center">${temp}°C</span>`;
    },

    getTempBadge(temp) {
        return this.getCpuTempBadge(temp);
    },
    });
})();
