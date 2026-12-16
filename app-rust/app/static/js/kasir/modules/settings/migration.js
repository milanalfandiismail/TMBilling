// app/static/js/kasir/modules/settings/migration.js
// Migration Manager & Dashboard Update Module (facade)

const M = window.__TM_SettingsMigration;

const MigrationModule = {
    _status: null,
    _selectedFile: null,
    _historyList: [],
    _searchQuery: '',
    _currentPage: 1,
    _pageSize: 6,
    _mobileView: 'status',
    _activeDetailRevision: null,
    _latestRelease: null,

    init() { return M.init(this); },
    _calcPageSize() { return M._calcPageSize(this); },
    _setupResizeListener() { return M._setupResizeListener(this); },
    _setupSearch() { return M._setupSearch(this); },
    _setupDropzone() { return M._setupDropzone(this); },
    _setupModalEvents() { return M._setupModalEvents(this); },
    load() { return M.load(this); },
    renderStatus(data) { return M.renderStatus(this, data); },
    _getFilteredHistory() { return M._getFilteredHistory(this); },
    renderHistoryPage() { return M.renderHistoryPage(this); },
    _updatePaginationControls(curr, total) { return M._updatePaginationControls(this, curr, total); },
    showDetail(revision) { return M.showDetail(this, revision); },
    closeDetail() { return M.closeDetail(this); },
    copyRevision() { return M.copyRevision(this); },
    prevPage() { return M.prevPage(this); },
    nextPage() { return M.nextPage(this); },
    switchMobileView(view) { return M.switchMobileView(this, view); },
    renderError(msg) { return M.renderError(this, msg); },
    previewFile(input) { return M.previewFile(this, input); },
    clearSelectedFile(e) { return M.clearSelectedFile(this, e); },
    checkGitHubUpdate() { return M.checkGitHubUpdate(this); },
    openConfirmModal() { return M.openConfirmModal(this); },
    closeConfirmModal() { return M.closeConfirmModal(this); },
    executeGitHubUpdate() { return M.executeGitHubUpdate(this); },
    uploadUpdate() { return M.uploadUpdate(this); },
    _runStepperAndUpdate(endpoint, payload, isFormData) { return M._runStepperAndUpdate(this, endpoint, payload, isFormData); },
};

window.MigrationModule = MigrationModule;

// Auto init dropzone, search & modal events when DOM ready
document.addEventListener('DOMContentLoaded', () => {
    MigrationModule._setupDropzone();
    MigrationModule._setupSearch();
    MigrationModule._setupResizeListener();
    MigrationModule._setupModalEvents();
});
