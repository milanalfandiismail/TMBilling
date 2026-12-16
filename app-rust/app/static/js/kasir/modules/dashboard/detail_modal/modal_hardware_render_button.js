(function () {
    const parts = window.__DashboardModalHardwareRenderParts = window.__DashboardModalHardwareRenderParts || {};

    parts.buildBaselineButton = function (args) {
        const { pcId, pcKode, escapeHtml } = args;
        return `                <div class="flex justify-end pt-2">
                    <button  data-on-click="DashboardDetailModal.registerBaselineFromModal" data-on-click-args='${JSON.stringify([pcId, escapeHtml(pcKode)]).split("'").join("&#39;")}'
                        class="px-4 py-2.5 bg-neutral-100 hover:bg-white text-black text-xs lg:max-xl:text-xs xl:text-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 font-mono shadow-md">
                        🔄 Update Baseline Resmi
                    </button>
                </div>
            </div>
        `;
    };
})();
