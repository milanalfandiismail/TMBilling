use super::types::ShutdownTick;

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
