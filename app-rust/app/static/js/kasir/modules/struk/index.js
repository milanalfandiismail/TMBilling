// app/static/js/kasir/modules/struk/index.js
// Facade; submodul struk_state.js, struk_history.js, struk_actions.js, struk_preview.js dimuat sebelum file ini.

const Struk = {
    currentData: null,
    currentPage: 1,
    perPage: 5,
    _hasResizeListener: false,
    currentDate: null,
    currentSubTab: 'billing',
    selectedId: null,
    searchQuery: '',
    searchDebounceTimer: null,
    _lastFingerprint: null,
};

Object.assign(Struk, window.__TM_StrukParts || {}, StrukPreview);
window.Struk = Struk;

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.Struk) window.Struk.init();
    }, 300);
});
