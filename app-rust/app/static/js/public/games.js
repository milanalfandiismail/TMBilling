// app/static/js/public/games.js

document.addEventListener('DOMContentLoaded', () => {
    const parts = window.__TMGamesParts || {};

    const GameLauncher = Object.assign({
        games: [],
        categories: [],
        currentType: 'all', // 'all', 'game', 'aplikasi'
        currentCategory: 'all',
        searchQuery: '',
    }, parts.data, parts.render);

    window.GameLauncher = GameLauncher;
    GameLauncher.init();
});
