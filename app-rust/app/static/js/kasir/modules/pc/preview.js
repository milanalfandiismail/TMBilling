(function () {
    window.__TM_PCParts = window.__TM_PCParts || {};
    Object.assign(window.__TM_PCParts, {
    updateAddPreview() {
        const prefixEl = document.getElementById('modal-pc-prefix');
        const numEl = document.getElementById('modal-pc-number');
        const prevEl = document.getElementById('modal-pc-preview');
        if (!prevEl) return;
        const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
        let num = (numEl?.value || '1').trim();
        if (num.length > 4) {
            num = num.slice(0, 4);
            if (numEl) numEl.value = num;
        }
        const kode = prefix ? `${prefix}-${num}` : num;
        prevEl.textContent = kode || '-';
    },

    updateBatchPreview() {
        const prefixEl = document.getElementById('modal-batch-prefix');
        const startEl = document.getElementById('modal-batch-start');
        const endEl = document.getElementById('modal-batch-end');
        const ipStartEl = document.getElementById('modal-batch-ip-start');
        const ipEndEl = document.getElementById('modal-batch-ip-end');
        const prevEl = document.getElementById('modal-batch-preview');
        if (!prevEl) return;

        const prefix = (prefixEl?.value || '').trim().toUpperCase().replace(/[-_]+$/, '');
        let startVal = (startEl?.value || '').trim();
        let endVal = (endEl?.value || '').trim();
        if (startVal.length > 4) {
            startVal = startVal.slice(0, 4);
            if (startEl) startEl.value = startVal;
        }
        if (endVal.length > 4) {
            endVal = endVal.slice(0, 4);
            if (endEl) endEl.value = endVal;
        }
        const start = parseInt(startVal || '0');
        const end = parseInt(endVal || '0');

        if (isNaN(start) || isNaN(end) || start < 1 || end < 1) {
            prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-amber-400 bg-amber-950/40 px-3 py-1 rounded border border-amber-500/30 tracking-tight';
            prevEl.textContent = 'Nomor unit wajib diisi (1-9999)';
            return;
        }

        if (start > end) {
            prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-rose-400 bg-rose-950/40 px-3 py-1 rounded border border-rose-500/30 tracking-tight';
            prevEl.textContent = `Error: No Mulai (${start}) > No Akhir (${end})`;
            return;
        }

        const count = end - start + 1;
        const kStart = prefix ? `${prefix}-${start}` : `${start}`;
        const kEnd = prefix ? `${prefix}-${end}` : `${end}`;

        // Check IP Range count if filled
        const ipStart = (ipStartEl?.value || '').trim();
        const ipEnd = (ipEndEl?.value || '').trim();
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

        if (ipStart && ipEnd) {
            if (ipRegex.test(ipStart) && ipRegex.test(ipEnd)) {
                const ipToInt = (ip) => ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
                const ipStartInt = ipToInt(ipStart);
                const ipEndInt = ipToInt(ipEnd);
                if (ipStartInt > ipEndInt) {
                    prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-rose-400 bg-rose-950/40 px-3 py-1 rounded border border-rose-500/30 tracking-tight';
                    prevEl.textContent = `Error: IP Awal > IP Akhir`;
                    return;
                }
                const ipCount = ipEndInt - ipStartInt + 1;
                if (ipCount !== count) {
                    prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-amber-400 bg-amber-950/40 px-3 py-1 rounded border border-amber-500/30 tracking-tight';
                    prevEl.textContent = `${kStart} s/d ${kEnd} (${count} Unit) • IP ${ipCount} Slot`;
                    return;
                }
            }
        }

        prevEl.className = 'text-xs lg:text-sm xl:text-base font-black font-mono text-emerald-400 bg-emerald-950/40 px-3 py-1 rounded border border-emerald-500/30 tracking-tight';
        prevEl.textContent = `${kStart} s/d ${kEnd} (${count} Unit)`;
    },
    });
})();
