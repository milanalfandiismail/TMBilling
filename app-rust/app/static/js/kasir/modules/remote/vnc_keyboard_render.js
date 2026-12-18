/**
 * VNC Client - Virtual Onscreen Keyboard Rendering
 */
window.__TMVncKeyboardRender = {
    toggleVirtualKeyboard(kbId, prefix = '') {
        const kb = document.getElementById(kbId);
        if (!kb) return;
        if (kb.classList.contains('hidden')) {
            kb.classList.remove('hidden');
            this.switchKeyboardLayout('letters', prefix);
        } else {
            kb.classList.add('hidden');
        }
    },

    switchKeyboardLayout(layout, prefix = '') {
        this.keyboardLayout = layout;
        const tabLetters = document.getElementById(`${prefix}kb-tab-letters`);
        const tabSymbols = document.getElementById(`${prefix}kb-tab-symbols`);
        const tabFunction = document.getElementById(`${prefix}kb-tab-function`);

        const activeClass = 'px-3 py-1 text-[10px] font-bold rounded bg-neutral-200 text-black transition-colors';
        const inactiveClass = 'px-3 py-1 text-[10px] font-bold rounded bg-[#171717] border border-[#262626] text-neutral-400 hover:bg-[#222] transition-colors';

        if (tabLetters) tabLetters.className = layout === 'letters' ? activeClass : inactiveClass;
        if (tabSymbols) tabSymbols.className = layout === 'symbols' ? activeClass : inactiveClass;
        if (tabFunction) tabFunction.className = layout === 'function' ? activeClass : inactiveClass;

        this.renderKeyboardKeys(`${prefix}kb-keys-grid`, prefix);
    },

    toggleKeyboardShift(gridId, prefix = '') {
        this.shiftActive = !this.shiftActive;
        this.renderKeyboardKeys(gridId, prefix);
    },

    renderKeyboardKeys(gridId, prefix = '') {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        grid.innerHTML = '';

        let rows;
        if (this.keyboardLayout === 'letters') rows = this.getLettersRows();
        else if (this.keyboardLayout === 'symbols') rows = this.getSymbolsRows();
        else if (this.keyboardLayout === 'function') rows = this.getFunctionRows();
        else rows = this.getLettersRows();

        rows.forEach(row => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'flex gap-1 justify-center w-full';

            row.forEach(key => {
                const btn = document.createElement('button');
                let label;
                let btnClass = 'py-2 px-1 rounded text-neutral-200 bg-[#141414] border border-[#222] transition-colors text-xs text-center flex-1 select-none touch-manipulation font-semibold active:scale-[0.98]';

                if (typeof key === 'string') {
                    const displayChar = this.shiftActive && this.keyboardLayout === 'letters' ? key.toUpperCase() : key;
                    label = displayChar;
                    this.bindVirtualKeyEvents(btn, key, gridId, prefix);
                } else {
                    label = key.label;
                    if (key.style) btnClass += ' ' + key.style;
                    this.bindVirtualKeyEvents(btn, key, gridId, prefix);
                }

                btn.className = btnClass;
                btn.textContent = label;
                rowDiv.appendChild(btn);
            });
            grid.appendChild(rowDiv);
        });
    }
};
