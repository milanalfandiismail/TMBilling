// app/static/js/public/tv_static_render.js

const tvEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

Object.assign(
    TVStaticSignage.prototype,
    (window.__TM_TVStaticRenderParts || {}).promo,
    (window.__TM_TVStaticRenderParts || {}).pc,
    (window.__TM_TVStaticRenderParts || {}).kantin,
    (window.__TM_TVStaticRenderParts || {}).misc
);

document.addEventListener('DOMContentLoaded', () => {
    window.tvStaticSignage = new TVStaticSignage();
});
