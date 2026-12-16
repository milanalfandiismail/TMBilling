// app/static/js/kasir/modules/server_monitor/server_monitor_metrics.js

(function () {
    window.__TMServerMonitorParts = window.__TMServerMonitorParts || {};
    Object.assign(window.__TMServerMonitorParts, {
    updateUI(data) {
        this.updateCpu(data.cpu);
        this.updateRam(data.ram);
        this.updateDiskList(data.disk);
        this.updateNicList(data.nic);
        this.updateGpuList(data.gpu);
    },

    updateCpu(cpu) {
        if (!cpu) return;
        document.getElementById('sm-cpu-val').innerText = `${cpu.percent.toFixed(1)}%`;
        if (cpu.name) document.getElementById('sm-cpu-name').innerText = cpu.name;
        
        const bar = document.getElementById('sm-cpu-bar');
        bar.style.width = `${cpu.percent}%`;
        this.updateBarColor(bar, cpu.percent);
        
        document.getElementById('sm-cpu-cores').innerText = `${cpu.cores || 0} Cores / ${cpu.threads || 0} Threads`;
        document.getElementById('sm-cpu-freq').innerText = cpu.freq_mhz > 0 ? `${cpu.freq_mhz} MHz` : '--';
        
        const tempEl = document.getElementById('sm-cpu-temp');
        if (tempEl) {
            if (cpu.temp !== undefined && cpu.temp !== null && cpu.temp !== "N/A" && cpu.temp !== "") {
                const parsedTemp = parseFloat(cpu.temp);
                if (!isNaN(parsedTemp)) {
                    tempEl.innerText = `${Math.round(parsedTemp)} °C`;
                } else {
                    tempEl.innerText = `${cpu.temp} °C`;
                }
            } else {
                tempEl.innerText = '--';
            }
        }
    },

    updateRam(ram) {
        if (!ram) return;
        document.getElementById('sm-ram-val').innerText = `${ram.percent.toFixed(1)}%`;
        
        const bar = document.getElementById('sm-ram-bar');
        bar.style.width = `${ram.percent}%`;
        this.updateBarColor(bar, ram.percent);
        
        const usedGb = (ram.used / (1024 ** 3)).toFixed(1);
        const totalGb = (ram.total / (1024 ** 3)).toFixed(1);
        
        document.getElementById('sm-ram-used').innerText = `${usedGb} GB Terpakai`;
        document.getElementById('sm-ram-total').innerText = `Total: ${totalGb} GB`;
    },
    });
})();
