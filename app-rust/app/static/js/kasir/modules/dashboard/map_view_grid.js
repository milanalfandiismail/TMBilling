// map_view_grid.js — grid-size helpers
window.__TMMapViewGrid = {
    _getGridSize: function(grup) {
        try {
            var s = localStorage.getItem('map_grid_'+grup);
            if (s) { var p = JSON.parse(s); return { cols: p.c||12, rows: p.r||7 }; }
        } catch(e) {}
        return { cols: 12, rows: 7 };
    },

    // Grid size hanya disimpan lokal di browser (localStorage), tidak disinkronkan ke server.
    _setGridSize: function(grup, cols, rows) {
        try { localStorage.setItem('map_grid_'+grup, JSON.stringify({c:cols,r:rows})); } catch(e) {}
    },
};
