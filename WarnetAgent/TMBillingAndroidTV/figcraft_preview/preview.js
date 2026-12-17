function switchScreen(screenId, btn) {
    document.querySelectorAll('.tv-screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    btn.classList.add('active');
}
