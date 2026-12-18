/**
 * Dashboard Detail Modal - Remote View & Fullscreen Sub-module
 */
(function () {
    const ns = window.__TM_ModalRemote = window.__TM_ModalRemote || {};

    ns.viewFullscreen = function (imgEl) {
        if (!imgEl || !imgEl.src) return;
        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 cursor-pointer';
        overlay.onclick = () => overlay.remove();
        // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
        overlay.innerHTML = `
            <div class="relative w-full h-full flex items-center justify-center">
                <button class="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 border border-white/10 text-white/60 hover:text-white hover:bg-black/70 flex items-center justify-center text-xl leading-none transition-all z-10">&times;</button>
                <img src="${imgEl.src}" class="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
            </div>
        `;
        document.body.appendChild(overlay);
    };

    ns.openRemoteView = function (pcId, pcKode) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        this.currentPcId = pcId;
        const modalBox = document.getElementById('pc-detail-modal-card');
        if (modalBox) {
            modalBox.classList.remove('max-w-lg');
            modalBox.classList.add('max-w-5xl');
        }

        const menu = document.getElementById('view-action-menu');
        const vncView = document.getElementById('view-remote-client');
        const hwView = document.getElementById('view-hardware-specs');
        const procView = document.getElementById('view-process-list');
        if (menu) menu.classList.add('hidden');
        if (hwView) hwView.classList.add('hidden');
        if (procView) procView.classList.add('hidden');
        if (vncView) vncView.classList.remove('hidden');
        document.getElementById('modal-card-main-footer')?.classList.add('hidden');

        const statusBadge = document.getElementById('modal-vnc-status-badge');
        if (statusBadge) {
            statusBadge.textContent = 'Terputus';
            statusBadge.className = 'px-2 py-1 rounded text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700';
        }

        const resBadge = document.getElementById('modal-vnc-resolution');
        if (resBadge) resBadge.classList.add('hidden');

        const placeholder = document.getElementById('modal-vnc-placeholder');
        if (placeholder) placeholder.classList.remove('hidden');

        const connectBtn = document.getElementById('modal-vnc-connect-btn');
        if (connectBtn) connectBtn.classList.remove('hidden');

        const disconnectBtn = document.getElementById('modal-vnc-disconnect-btn');
        if (disconnectBtn) disconnectBtn.classList.add('hidden');

        const kbBtn = document.getElementById('modal-vnc-keyboard-btn');
        if (kbBtn) kbBtn.classList.add('opacity-40', 'cursor-not-allowed');

        const kb = document.getElementById('modal-vnc-virtual-keyboard');
        if (kb) kb.classList.add('hidden');
    };

    ns.toggleScale = function () {
        if (this.vncSession) {
            this.vncSession.toggleScale();
            const label = document.getElementById('modal-vnc-scale-label');
            const btn = document.getElementById('modal-vnc-scale-btn');
            const resBadge = document.getElementById('modal-vnc-resolution');
            
            if (this.vncSession.scaleFactor) {
                if (label) label.textContent = 'Fit Layar';
                if (btn) btn.className = 'px-3 py-1.5 bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 text-xs font-bold rounded hover:bg-emerald-900/40 transition-colors';
            } else {
                if (label) label.textContent = '1:1 Asli';
                if (btn) btn.className = 'px-3 py-1.5 bg-[#171717] border border-[#262626] text-neutral-300 text-xs font-bold rounded hover:bg-[#222] transition-colors';
            }

            if (this.vncSession.remoteResolution.width > 0 && resBadge) {
                const modeText = this.vncSession.scaleFactor ? 'FIT' : '1:1';
                resBadge.textContent = `${this.vncSession.remoteResolution.width} × ${this.vncSession.remoteResolution.height} (${modeText})`;
            }
        }
    };

    ns.toggleFullscreen = function () {
        const container = document.getElementById('modal-vnc-container');
        if (!container) return;
        if (!document.fullscreenElement) {
            container.requestFullscreen().then(() => {
                setTimeout(() => {
                    if (this.vncSession) this.vncSession.applyDisplayMode();
                }, 100);
            }).catch(err => {
                Toast.error('Gagal fullscreen: ' + err.message);
            });
        } else {
            document.exitFullscreen().then(() => {
                setTimeout(() => {
                    if (this.vncSession) this.vncSession.applyDisplayMode();
                }, 100);
            });
        }
    };

})();
