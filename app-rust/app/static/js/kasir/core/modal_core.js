window.Modal = {
    activeModal: null,
    escHandler: null,

    open(id) {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('hidden');
            el.classList.add('flex');
            document.body.style.overflow = 'hidden';
        }
    },

    close(id) {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('flex');
            document.body.style.overflow = '';
        }
    },

    /**
     * Show a dynamic modal.
     * @param {string} html - The inner HTML content.
     * @param {Function} [onClose] - Callback when modal closes.
     * @param {Object} [options] - Options object.
     * @param {boolean} [options.disableBackdropClose=true] - If true (default), backdrop click & ESC will NOT close.
     */
    show(html, onClose, options = {}) {
        if (this.activeModal) this.closeModal();

        const modalDiv = document.createElement('div');
        modalDiv.className = 'fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-2.5 sm:p-4 md:p-6 overflow-y-auto overscroll-contain';
        modalDiv.innerHTML = html;

        document.body.appendChild(modalDiv);
        document.body.style.overflow = 'hidden';
        this.activeModal = modalDiv;
        this.activeOnClose = (typeof onClose === 'function') ? onClose : null;

        // Default: backdrop click & ESC are disabled (close only via X / Batal button)
        const closeOnBackdrop = options.disableBackdropClose === false;
        if (closeOnBackdrop) {
            modalDiv.addEventListener('click', (e) => {
                if (e.target === modalDiv) this.closeModal();
            });
            this.escHandler = (e) => {
                if (e.key === 'Escape') this.closeModal();
            };
            document.addEventListener('keydown', this.escHandler);
        }
    },

    closeModal(onClose) {
        if (this.activeModal) {
            const modalToClose = this.activeModal;
            const callback = (typeof onClose === 'function') ? onClose : this.activeOnClose;
            this.activeModal = null;
            this.activeOnClose = null;
            modalToClose.remove();
            if (!this.activeModal) {
                document.body.style.overflow = '';
            }
            if (this.escHandler) {
                document.removeEventListener('keydown', this.escHandler);
                this.escHandler = null;
            }
            if (callback) callback();
        }
    },
};
