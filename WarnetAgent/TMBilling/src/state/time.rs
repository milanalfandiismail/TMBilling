use super::types::ShutdownTick;

/// Polling mengirim menit bulat yang bisa lebih besar dari jam lokal (server baru
/// menurunkan angka tiap menit), jadi kenaikan kecil diabaikan. Hanya top-up
/// (> 1 menit di atas jam lokal) atau sesi yang dipotong jauh yang menimpa jam lokal.
pub fn sync_remaining(current: i64, server_secs: i64) -> i64 {
    if current <= 0 || server_secs > current + 60 || server_secs < current - 120 {
        server_secs
    } else {
        current
    }
}

/// Logout sekali saat waktu habis, termasuk saat layar sedang terkunci.
pub fn should_autolock(remaining: i64, has_session: bool) -> bool {
    remaining <= 0 && has_session
}

/// Timer shutdown hanya berjalan saat tidak ada sesi, dan hanya diarm sekali
/// supaya poll 5 detik tidak mengembalikannya ke nilai awal.
pub fn arm_shutdown(current: Option<i64>, timer: Option<u32>, has_session: bool) -> Option<i64> {
    if has_session {
        return None;
    }
    match timer {
        Some(t) if t > 0 => Some(current.unwrap_or(i64::from(t))),
        _ => None,
    }
}

/// Layar login kiosk. Murni tanpa gpui supaya input bisa dites.
/// Format durasi seperti klien Tauri: "1 jam 30 menit", "30 menit", "Sesi Berakhir".
/// Sesi admin/emergency tidak punya hitung mundur: tampilkan label System.
pub fn timer_text(is_admin: bool, secs: i64) -> String {
    if is_admin {
        "System".to_string()
    } else {
        human_time(secs)
    }
}
pub fn human_time(secs: i64) -> String {
    if secs <= 0 {
        return "Sesi Berakhir".to_string();
    }
    // Server membulatkan sisa menit ke atas (durasi - floor(elapsed)); ceil agar angkanya sama.
    let minutes = (secs + 59) / 60;
    let hours = minutes / 60;
    let rest = minutes % 60;
    match (hours, rest) {
        (0, 0) => "0 menit".to_string(),
        (0, m) => format!("{m} menit"),
        (h, 0) => format!("{h} jam"),
        (h, m) => format!("{h} jam {m} menit"),
    }
}

/// Hitung mundur shutdown; nol memicu aksi, bukan berhenti diam.
pub fn tick_shutdown(current: Option<i64>) -> ShutdownTick {
    match current {
        None => ShutdownTick::Idle,
        Some(secs) if secs > 1 => ShutdownTick::Counting(secs - 1),
        Some(_) => ShutdownTick::Fire,
    }
}

/// Sisa waktu lokal berkurang satu detik, tidak pernah negatif.
pub fn tick_remaining(remaining: i64) -> i64 {
    (remaining - 1).max(0)
}

/// Halaman dibulatkan ke atas; daftar kosong tetap satu halaman.
pub fn page_count(total: usize, per_page: usize) -> usize {
    if per_page == 0 {
        return 1;
    }
    let pages = total.div_ceil(per_page);
    if pages == 0 {
        1
    } else {
        pages
    }
}
