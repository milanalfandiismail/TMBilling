/**
 * Menu CRUD & Image Cropper Sub-module
 * Menangani form tambah/edit menu, canvas cropper 4:3, penghapusan, dan lightbox preview.
 */
window.MenuCrud = {
    ...(window.__TM_MenuCrudState || {}),
    ...(window.__TM_MenuCrudCropper || {}),
    ...(window.__TM_MenuCrudModal || {}),
    ...(window.__TM_MenuCrudSubmit || {}),
    ...(window.__TM_MenuCrudLightbox || {})
};
