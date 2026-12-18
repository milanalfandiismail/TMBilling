(function () {
    const ns = window.__TM_ShiftHistory || (window.__TM_ShiftHistory = {});
    ns.presets = {
    getDateRange(preset) {
        const now = new Date();
        const formatDate = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        switch (preset) {
            case 'today': {
                const todayStr = formatDate(now);
                return { mulai: todayStr, selesai: todayStr };
            }
            case 'yesterday': {
                const y = new Date(now);
                y.setDate(y.getDate() - 1);
                const yStr = formatDate(y);
                return { mulai: yStr, selesai: yStr };
            }
            case '7days': {
                const start = new Date(now);
                start.setDate(start.getDate() - 6);
                return { mulai: formatDate(start), selesai: formatDate(now) };
            }
            case '30days': {
                const start = new Date(now);
                start.setDate(start.getDate() - 29);
                return { mulai: formatDate(start), selesai: formatDate(now) };
            }
            case 'this_month': {
                const first = new Date(now.getFullYear(), now.getMonth(), 1);
                const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                return { mulai: formatDate(first), selesai: formatDate(last) };
            }
            case 'last_month': {
                const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const last = new Date(now.getFullYear(), now.getMonth(), 0);
                return { mulai: formatDate(first), selesai: formatDate(last) };
            }
            case 'all':
            default:
                return { mulai: '', selesai: '' };
        }
    },

    setPeriodePreset(preset) {
        const select = document.getElementById('filter-shift-periode');
        if (select) {
            select.value = preset;
        }

        document.querySelectorAll('.shift-preset-btn').forEach(btn => {
            const onclickAttr = btn.getAttribute('onclick') || '';
            if (onclickAttr.includes(`'${preset}'`)) {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-bold transition-colors';
            } else {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-[#161616] hover:bg-[#222] text-neutral-300 hover:text-white border border-[#262626] rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-semibold transition-colors';
            }
        });

        this.onPeriodeChange();
    },

    onPeriodeChange() {
        const select = document.getElementById('filter-shift-periode');
        const customContainer = document.getElementById('shift-custom-date-container');
        const mulaiInput = document.getElementById('filter-shift-mulai');
        const selesaiInput = document.getElementById('filter-shift-selesai');

        const val = select ? select.value : 'all';

        // Update pill highlight to match select value
        document.querySelectorAll('.shift-preset-btn').forEach(btn => {
            const onclickAttr = btn.getAttribute('onclick') || '';
            if (onclickAttr.includes(`'${val}'`)) {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-bold transition-colors';
            } else {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-[#161616] hover:bg-[#222] text-neutral-300 hover:text-white border border-[#262626] rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-semibold transition-colors';
            }
        });

        if (val === 'custom') {
            if (customContainer) {
                customContainer.classList.remove('hidden');
                customContainer.classList.add('flex');
            }
        } else {
            if (customContainer) {
                customContainer.classList.add('hidden');
                customContainer.classList.remove('flex');
            }
            const range = this.getDateRange(val);
            if (mulaiInput) mulaiInput.value = range.mulai;
            if (selesaiInput) selesaiInput.value = range.selesai;
        }

        this.loadHistory();
    },

    resetHistoryFilter() {
        const periodeSelect = document.getElementById('filter-shift-periode');
        if (periodeSelect) periodeSelect.value = 'all';

        const kasirSelect = document.getElementById('filter-shift-kasir');
        if (kasirSelect) kasirSelect.value = '';

        const mulaiInput = document.getElementById('filter-shift-mulai');
        if (mulaiInput) mulaiInput.value = '';

        const selesaiInput = document.getElementById('filter-shift-selesai');
        if (selesaiInput) selesaiInput.value = '';

        const customContainer = document.getElementById('shift-custom-date-container');
        if (customContainer) {
            customContainer.classList.add('hidden');
            customContainer.classList.remove('flex');
        }

        document.querySelectorAll('.shift-preset-btn').forEach(btn => {
            const onclickAttr = btn.getAttribute('onclick') || '';
            if (onclickAttr.includes("'all'")) {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-bold transition-colors';
            } else {
                btn.className = 'shift-preset-btn px-2.5 py-1 bg-[#161616] hover:bg-[#222] text-neutral-300 hover:text-white border border-[#262626] rounded text-[11px] lg:max-xl:text-xs xl:text-sm font-semibold transition-colors';
            }
        });

        this.loadHistory();
    },

    async loadHistoryKasirList() {
        const select = document.getElementById('filter-shift-kasir');
        if (!select) return;

        try {
            const data = await API.shift.kasirList();
            const kasirList = data?.kasir || [];
            const currentVal = select.value;

            select.innerHTML = '<option value="">Semua Kasir</option>';
            kasirList.forEach(k => {
                select.innerHTML += `<option value="${Utils.escapeHtml(k.id)}">${Utils.escapeHtml(k.nama || k.username || 'Kasir #' + k.id)}</option>`;
            });

            if (currentVal) {
                select.value = currentVal;
            }
        } catch (err) {
            console.error('[Shift] Gagal memuat daftar kasir untuk filter:', err);
        }
    },
    };
})();
