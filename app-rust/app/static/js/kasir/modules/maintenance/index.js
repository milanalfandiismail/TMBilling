// static/js/kasir/modules/maintenance/index.js
// Facade: implementasi dipecah ke modul maintenance/*.js yang dimuat sebelumnya.

const Maintenance = {
    tickets: [],
    pcs: [],
    currentPage: 1,
    perPage: 5,
    totalPages: 1,
    pcSelectContext: '',
    _lastFingerprint: null,

    resetState() {
        this.tickets = [];
        this.pcs = [];
        this.currentPage = 1;
        this.totalPages = 1;
        this.pcSelectContext = '';
    },

    async init() {
        await this.loadPCs();
        await this.load();
    },
};

Object.assign(
    Maintenance,
    (window.__TM_Maintenance && window.__TM_Maintenance.api) || {},
    (window.__TM_Maintenance && window.__TM_Maintenance.pcSelect) || {},
    (window.__TM_Maintenance && window.__TM_Maintenance.render) || {},
    (window.__TM_Maintenance && window.__TM_Maintenance.create) || {},
    (window.__TM_Maintenance && window.__TM_Maintenance.update) || {},
    (window.__TM_Maintenance && window.__TM_Maintenance.detail) || {}
);
