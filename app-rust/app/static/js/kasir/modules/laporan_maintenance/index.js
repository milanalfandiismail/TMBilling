// app/static/js/kasir/modules/laporan_maintenance/index.js
const LaporanMaintenance = Object.assign({},
    (window.__TM_LaporanMaintenanceParts || {}).state,
    (window.__TM_LaporanMaintenanceParts || {}).load,
    (window.__TM_LaporanMaintenanceParts || {}).render,
    (window.__TM_LaporanMaintenanceParts || {}).detail,
    (window.__TM_LaporanMaintenanceParts || {}).pagination,
    (window.__TM_LaporanMaintenanceParts || {}).exportReport
);
