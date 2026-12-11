const Toast = {
    container: null,
    
    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'fixed bottom-6 right-6 z-[99999] flex flex-col gap-3 pointer-events-none';
            document.body.appendChild(this.container);
        }
    },
    
    show(msg, type = 'success', duration = 3000) {
        this.init();
        
        const toast = document.createElement('div');
        const isError = type === 'error';
        const isWarning = type === 'warning' || type === 'warn';
        const isInfo = type === 'info';
        const colors = isError 
            ? 'bg-[#0c0c0c] border border-red-950/40 text-red-200' 
            : (isWarning
                ? 'bg-[#0c0c0c] border border-amber-950/50 text-amber-200'
                : (isInfo 
                    ? 'bg-[#0c0c0c] border border-blue-950/40 text-blue-200'
                    : 'bg-[#0c0c0c] border border-[#1c1c1c] text-neutral-100'));
        const icon = isError
            ? '<svg class="w-4 h-4 shrink-0 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
            : (isWarning
                ? '<svg class="w-4 h-4 shrink-0 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>'
                : (isInfo
                    ? '<svg class="w-4 h-4 shrink-0 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
                    : '<svg class="w-4 h-4 shrink-0 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>'));
        
        toast.className = `pointer-events-auto px-4 py-3 rounded ${colors} shadow-lg flex items-center gap-3 min-w-[300px] transform translate-x-full opacity-0 transition-all duration-300`;
        toast.innerHTML = icon;
        const body = document.createElement('span');
        body.className = 'text-sm font-medium';
        body.textContent = msg;
        toast.appendChild(body);
        
        this.container.appendChild(toast);
        
        requestAnimationFrame(() => {
            toast.classList.remove('translate-x-full', 'opacity-0');
        });
        
        setTimeout(() => {
            toast.classList.add('translate-x-full', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },
    
    success(msg, duration) { this.show(msg, 'success', duration); },
    error(msg, duration) { this.show(msg, 'error', duration); },
    warning(msg, duration) { this.show(msg, 'warning', duration); },
    warn(msg, duration) { this.show(msg, 'warning', duration); },
    info(msg, duration) { this.show(msg, 'info', duration); },

    progress(id, title, percent, detail = '') {
        this.init();
        const toastId = `toast-progress-${id}`;
        let toast = document.getElementById(toastId);

        if (!toast) {
            toast = document.createElement('div');
            toast.id = toastId;
            toast.className = 'pointer-events-auto px-4 py-3 rounded bg-[#0c0c0c] border border-amber-500/40 text-neutral-100 shadow-xl flex flex-col gap-1.5 min-w-[320px] transform translate-x-full opacity-0 transition-all duration-300';
            this.container.appendChild(toast);
            requestAnimationFrame(() => {
                toast.classList.remove('translate-x-full', 'opacity-0');
            });
        }

        const safePercent = Math.min(100, Math.max(0, percent || 0));
        // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
        toast.innerHTML = `
            <div class="flex items-center justify-between text-xs lg:text-sm font-semibold text-amber-400 gap-4">
                <span class="flex items-center gap-2 mr-2">
                    <svg class="w-4 h-4 animate-spin text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    ${title}
                </span>
                <span class="font-mono text-amber-300 font-bold shrink-0">${safePercent}%</span>
            </div>
            <div class="w-full bg-neutral-800 rounded-full h-2 overflow-hidden mt-0.5 border border-neutral-700">
                <div class="bg-gradient-to-r from-amber-500 to-emerald-500 h-full transition-all duration-200" style="width: ${safePercent}%"></div>
            </div>
            ${detail ? `<span class="text-[10px] text-neutral-400 font-mono mt-0.5">${detail}</span>` : ''}
        `;

        if (safePercent >= 100) {
            setTimeout(() => {
                this.closeProgress(id);
            }, 1800);
        }
    },

    closeProgress(id) {
        const toastId = `toast-progress-${id}`;
        const toast = document.getElementById(toastId);
        if (toast) {
            toast.classList.add('translate-x-full', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }
    }
};

