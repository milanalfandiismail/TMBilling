use std::fs::File;
use std::io::Write;

pub(super) fn write_stop_tokens(plain_password: &str) {
    // 1. Tulis token asli ke stop.token untuk memerintahkan watchdog mati legal
    if let Ok(mut file) = File::create("stop.token") {
        let _ = write!(file, "{}", plain_password);
    }
    if let Ok(mut file) = File::create("C:\\TMBILLING\\stop.token") {
        let _ = write!(file, "{}", plain_password);
    }
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        let mut p = std::path::PathBuf::from(localappdata);
        p.push("TMBilling");
        let _ = std::fs::create_dir_all(&p);
        p.push("stop.token");
        if let Ok(mut file) = File::create(p) {
            let _ = write!(file, "{}", plain_password);
        }
    }
}
