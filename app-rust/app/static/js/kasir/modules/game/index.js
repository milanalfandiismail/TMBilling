// app/static/js/kasir/modules/game/index.js

const GameManagement = Object.assign({
    games: [],
    categories: [],
    currentType: 'all',
    currentCategory: 'all',
    searchQuery: '',
    selectedCategories: [],
    currentPage: 1,
    perPage: 8,
    _hasResizeListener: false,
    _wasMobile: null,
    arsipMode: false,

    // Canvas Cropper State (Aspect Ratio 3:4)
    cropperState: {
        image: null,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        isDragging: false,
        startX: 0,
        startY: 0,
        isImageModified: false,
        existingIconUrl: null
    },

    _lastFingerprint: null,
}, window.__TM_GameParts || {});

window.GameManagement = GameManagement;
