// app/static/js/kasir/modules/server_monitor/server_monitor_devices.js

(function () {
    window.__TMServerMonitorParts = window.__TMServerMonitorParts || {};
    Object.assign(window.__TMServerMonitorParts, {
    updateDiskList(disks) {
        const container = document.getElementById('sm-disk-list');
        if (!disks || disks.length === 0) {
            container.innerHTML = '<div class="text-[11px] text-neutral-600 font-mono italic col-span-full">Tidak ada storage</div>';
            return;
        }
        
        let html = '';
        const alertDevices = [];
        disks.forEach(d => {
            const usedGb = (d.used / (1024**3)).toFixed(1);
            const totalGb = (d.total / (1024**3)).toFixed(1);
            const freeGb = (d.free / (1024**3)).toFixed(1);
            
            let color = 'bg-purple-500';
            if (d.percent > 90) color = 'bg-red-500';
            else if (d.percent > 75) color = 'bg-yellow-500';
            
            html += `
                <div class="bg-[#0e0e0e] border border-[#1f1f1f] rounded-xl p-4 flex flex-col justify-between hover:border-neutral-700 transition-colors">
                    <div>
                        <div class="flex justify-between items-baseline mb-2">
                            <span class="text-xs lg:text-sm font-bold text-neutral-200 font-mono flex items-center gap-1.5 truncate" title="${Utils.escapeHtml(d.device)} ${d.fstype ? `(${Utils.escapeHtml(d.fstype)})` : ''}">
                                <svg class="w-4 h-4 text-purple-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                                <span>${Utils.escapeHtml(d.device)}</span> ${d.fstype ? `<span class="text-[10px] text-neutral-500">(${Utils.escapeHtml(d.fstype)})</span>` : ''}
                            </span>
                            <span class="text-base lg:text-lg font-black text-neutral-100 font-mono">${d.percent.toFixed(1)}%</span>
                        </div>
                        <div class="h-2.5 w-full bg-[#1a1a1a] rounded-full overflow-hidden mb-3.5 border border-[#262626]">
                            <div class="h-full ${color} rounded-full transition-all duration-500" style="width: ${d.percent}%"></div>
                        </div>
                    </div>
                    <div class="flex justify-between text-[11px] lg:text-xs text-neutral-400 font-mono bg-[#070707] p-2.5 rounded-lg border border-[#1a1a1a]">
                        <span>Free: <span class="text-neutral-200 font-bold">${freeGb} GB</span></span>
                        <span class="text-purple-400 font-bold">Total: ${totalGb} GB</span>
                    </div>
                </div>
            `;
            
            // Alert logic
            if (d.percent > 95 && d.mountpoint === 'C:\\') {
                alertDevices.push({ mountpoint: d.mountpoint, freeGb });
            }
        });
        const alertKey = alertDevices.map(a => a.mountpoint).join('|');
        if (alertKey && alertKey !== this._lastDiskAlertKey) {
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast(`Peringatan: Storage C: hampir penuh! Sisa ${alertDevices[0].freeGb} GB`, 'warning');
            }
        }
        this._lastDiskAlertKey = alertKey || null;
        container.innerHTML = html;
    },

    updateNicList(nics) {
        const container = document.getElementById('sm-nic-list');
        if (!nics || nics.length === 0) {
            container.innerHTML = '<div class="text-[11px] text-neutral-600 font-mono italic col-span-full">Tidak ada network adapter</div>';
            return;
        }
        
        // Sort NICs: Active first, then by speed (highest first), then alphabetically
        nics.sort((a, b) => {
            if (a.is_up && !b.is_up) return -1;
            if (!a.is_up && b.is_up) return 1;
            if (a.speed_mbps !== b.speed_mbps) {
                return (b.speed_mbps || 0) - (a.speed_mbps || 0);
            }
            return (a.name || '').localeCompare(b.name || '');
        });
        
        let html = '';
        nics.forEach(n => {
            const rxKbps = (n.rx_bytes_sec / 1024).toFixed(1);
            const txKbps = (n.tx_bytes_sec / 1024).toFixed(1);
            const statusDot = n.is_up ? '<span class="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_5px_rgba(6,182,212,0.8)]"></span>' : '<span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>';
            let speedClass = 'text-neutral-500';
            let speedText = '';
            if (n.speed_mbps > 0) {
                speedText = n.speed_mbps + ' Mbps';
                if (n.speed_mbps >= 1000) {
                    speedClass = 'text-emerald-500 font-bold drop-shadow-[0_0_2px_rgba(16,185,129,0.3)]';
                } else if (n.speed_mbps <= 100) {
                    speedClass = 'text-rose-500 font-bold drop-shadow-[0_0_2px_rgba(244,63,94,0.3)]';
                } else {
                    speedClass = 'text-blue-400 font-bold';
                }
            }
            
            html += `
                <div class="bg-[#0e0e0e] border border-[#1f1f1f] rounded-xl p-4 flex flex-col justify-between hover:border-neutral-700 transition-colors">
                    <div>
                        <div class="flex justify-between items-baseline mb-2">
                            <span class="text-xs lg:text-sm font-bold text-neutral-300 truncate max-w-[200px] flex items-center gap-1.5" title="${Utils.escapeHtml(n.name)}">
                                ${statusDot} ${Utils.escapeHtml(n.name)}
                            </span>
                            <span class="text-sm lg:text-base ${speedClass} font-mono">${speedText}</span>
                        </div>
                        <div class="text-[11px] lg:text-xs text-neutral-400 font-mono mb-3.5">
                            IP: <span class="text-cyan-500 font-semibold">${Utils.escapeHtml(n.ip_address)}</span>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-[11px] lg:text-xs text-neutral-400 font-mono bg-[#070707] p-2.5 rounded-lg border border-[#1a1a1a]">
                        <div class="flex items-center gap-1.5 truncate">
                            <svg class="w-3.5 h-3.5 text-cyan-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path></svg>
                            <span class="font-bold text-neutral-200 truncate">${rxKbps} KB/s</span>
                        </div>
                        <div class="flex items-center gap-1.5 truncate">
                            <svg class="w-3.5 h-3.5 text-blue-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                            <span class="font-bold text-neutral-200 truncate">${txKbps} KB/s</span>
                        </div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    },
    });
})();
