(function () {
    const ns = window.__TM_Log = window.__TM_Log || {};
    ns.formatter = ns.formatter || {};
    Object.assign(ns.formatter, {
    formatGenericObject(obj, depth = 0) {
        if (!obj || Object.keys(obj).length === 0) return '';
        let itemsHtml = '';

        Object.keys(obj).forEach(k => {
            const label = this.formatKey(k);
            const val = obj[k];

            if (val && typeof val === 'object' && !Array.isArray(val)) {
                itemsHtml += `
                    <div class="py-1 border-b border-[#1c1c1c]/30 text-xs">
                        <div class="text-neutral-500 font-semibold uppercase tracking-wider mb-1">${this.escapeHtml(label)}</div>
                        <div class="border-l-2 border-[#1c1c1c] pl-3 py-1 mt-1 space-y-1">
                            ${this.formatGenericObject(val, depth + 1)}
                        </div>
                    </div>`;
            } else if (Array.isArray(val)) {
                itemsHtml += `
                    <div class="py-1 border-b border-[#1c1c1c]/30 text-xs">
                        <div class="text-neutral-500 font-semibold uppercase tracking-wider mb-1">${this.escapeHtml(label)}</div>
                        <div class="pl-3 py-1">
                            ${this.formatGenericArray(val, depth + 1)}
                        </div>
                    </div>`;
            } else {
                const formattedVal = this.formatValue(k, val);
                itemsHtml += `
                    <div class="flex justify-between items-center py-1 border-b border-[#1c1c1c]/30 text-xs">
                        <span class="text-neutral-500 font-semibold uppercase tracking-wider">${this.escapeHtml(label)}</span>
                        <span class="text-neutral-200 font-mono">${this.escapeHtml(formattedVal)}</span>
                    </div>`;
            }
        });

        return itemsHtml;
    },

    formatGenericArray(arr, depth = 0) {
        if (!arr || arr.length === 0) return '';
        let itemsHtml = '';
        arr.forEach((item, idx) => {
            if (item && typeof item === 'object') {
                itemsHtml += `
                    <div class="p-2 bg-[#0c0c0c] border border-[#1c1c1c] rounded text-xs space-y-1 my-1">
                        <div class="text-neutral-500 font-mono">Item #${idx + 1}</div>
                        ${this.formatGenericObject(item, depth + 1)}
                    </div>`;
            } else {
                itemsHtml += `<span class="inline-block px-2 py-0.5 bg-[#171717] border border-[#262626] rounded text-neutral-300 font-mono text-[10px] mr-1 mb-1">${item}</span>`;
            }
        });
        return `<div class="flex flex-wrap">${itemsHtml}</div>`;
    },
    });
})();
