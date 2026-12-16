// map_view.js — Floor Plan / Map View dashboard PC
// pos_x=-1 & pos_y=-1 = unmapped (0-indexed). pos_x=0 = kolom 1, pos_y=0 = baris 1.
// Grid size strict: atur Kolom/Baris di modal, langsung fix ukuran.

const MapView = Object.assign({
    cellW: 120,
    cellH: 90,
    editorCellW: 75,
    editorCellH: 55,
    _selectedPcId: null,
    _editorGrup: ""
}, window.__TMMapViewGrid || {}, window.__TMMapViewEditor || {}, window.__TMMapViewSave || {}, window.__TMMapViewStatus || {});

window.MapView = MapView;
