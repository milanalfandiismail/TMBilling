/**
 * Menu Catalog Sub-module
 * Menangani state katalog, view switcher, filter stok, render produk, dan restock modal.
 */
window.MenuCatalog = {
    items: [],
    archivedItems: [],
    cart: [], // Array of { menu: MenuItem, jumlah: number }
    currentView: 'active', // 'active' | 'archived'
    stockFilter: 'all', // 'all' | 'available' | 'out_of_stock'
    
    // Canvas Image Cropper & Zoom State (4:3 ratio)
    cropperState: {
        image: null,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        isDragging: false,
        startX: 0,
        startY: 0,
        isImageModified: false,
        existingImageUrl: null
    },
    _cropperEventsBound: false,
    _scrollBound: false,
    _cartScrollBound: false,
    _lastFingerprint: null,
    ...(window.__TM_MenuCatalogView || {}),
    ...(window.__TM_MenuCatalogData || {}),
    ...(window.__TM_MenuCatalogRender || {}),
    ...(window.__TM_MenuCatalogRestock || {}),
};
