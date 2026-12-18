// app/static/js/kasir/modules/server_monitor/server_monitor_gpu.js

(function () {
    window.__TMServerMonitorParts = window.__TMServerMonitorParts || {};
    Object.assign(window.__TMServerMonitorParts, {
    updateGpuList(gpus) {
        const wrapper = document.getElementById('sm-gpu-container');
        const container = document.getElementById('sm-gpu-list');
        
        if (!gpus || gpus.length === 0) {
            wrapper.style.display = 'none';
            return;
        }
        
        wrapper.style.display = 'block';
        let html = '';
        gpus.forEach(g => {
            let bodyHtml = '';
            const loadNum = typeof g.load === 'number' ? g.load : parseFloat(g.load);
            if (g.load !== "N/A" && g.load !== null && g.load !== undefined && g.load !== "" && !isNaN(loadNum)) {
                const loadStr = `${loadNum.toFixed(1)}%`;
                let tempStr = "N/A";
                if (g.temp_c !== "N/A" && g.temp_c !== undefined && g.temp_c !== null && g.temp_c !== "") {
                    const parsedGpuTemp = parseFloat(g.temp_c);
                    tempStr = !isNaN(parsedGpuTemp) ? `${Math.round(parsedGpuTemp)} °C` : `${g.temp_c} °C`;
                }
                let color = 'bg-rose-500';
                let barWidth = Math.max(0, Math.min(100, loadNum));
                if (barWidth > 85) color = 'bg-red-500';
                else if (barWidth > 70) color = 'bg-yellow-500';
                
                bodyHtml = `
                    <div class="flex flex-col justify-between">
                        <div class="flex justify-between items-baseline mb-2">
                            <span class="text-sm lg:text-base font-bold text-neutral-300 truncate max-w-[200px]" title="${Utils.escapeHtml(g.name)}">
                                ${Utils.escapeHtml(g.name)}
                            </span>
                            <span class="text-lg lg:text-xl font-black text-neutral-100 font-mono">${loadStr}</span>
                        </div>
                        <div class="h-3 w-full bg-[#1a1a1a] rounded-full overflow-hidden mb-4">
                            <div class="h-full ${color} rounded-full transition-all duration-500" style="width: ${barWidth}%"></div>
                        </div>
                        <div class="flex justify-between text-xs lg:text-sm text-neutral-500 font-mono bg-[#0c0c0c] p-3 rounded-lg border border-[#1a1a1a]">
                            <span>Temp: <span class="text-rose-500 font-bold">${tempStr}</span></span>
                            ${g.mem_total_mb > 0 ? `<span>VRAM: <span class="text-rose-500 font-bold">${(g.mem_used_mb / 1024).toFixed(1)} / ${(g.mem_total_mb / 1024).toFixed(1)} GB</span></span>` : '<span>VRAM: <span class="text-rose-500 font-bold">N/A</span></span>'}
                        </div>
                    </div>
                `;
            } else {
                bodyHtml = `
                    <div class="flex flex-col mb-1">
                        <span class="text-xs lg:text-sm font-bold text-neutral-300 truncate w-full" title="${Utils.escapeHtml(g.name)}">
                            ${Utils.escapeHtml(g.name)}
                        </span>
                        <span class="text-[10px] lg:text-xs text-neutral-500 italic mt-1">Data sensor tidak tersedia (Hanya mendukung NVIDIA)</span>
                    </div>
                `;
            }
            
            html += `
                <div class="bg-[#111] p-3 rounded-lg border border-[#1a1a1a]">
                    ${bodyHtml}
                </div>
            `;
        });
        container.innerHTML = html;
    },

    updateBarColor(barElement, percent) {
        barElement.classList.remove('bg-emerald-500', 'bg-yellow-500', 'bg-red-500', 'bg-blue-500', 'bg-purple-500');
        
        if (percent > 85) {
            barElement.classList.add('bg-red-500');
        } else if (percent > 70) {
            barElement.classList.add('bg-yellow-500');
        } else {
            // Default colors based on ID
            if (barElement.id.includes('cpu')) barElement.classList.add('bg-emerald-500');
            else if (barElement.id.includes('ram')) barElement.classList.add('bg-blue-500');
            else if (barElement.id.includes('disk')) barElement.classList.add('bg-purple-500');
            else barElement.classList.add('bg-emerald-500');
        }
    }
    });
})();
