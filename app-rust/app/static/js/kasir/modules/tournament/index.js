// app/static/js/kasir/modules/tournament/index.js

(function () {
    const parts = window.__TM_TournamentParts || {};
    const Tournament = Object.assign({}, parts.core, parts.detail, parts.playoffs, parts.swiss, parts.modals, parts.qualify);
    window.Tournament = Tournament;
})();
