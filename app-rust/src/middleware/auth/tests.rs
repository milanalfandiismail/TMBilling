use super::*;
use crate::config::Config;
use std::path::PathBuf;

fn cfg() -> Config {
    let mut root = std::env::temp_dir();
    root.push(format!("tm_auth_{}", std::process::id()));
    std::fs::create_dir_all(&root).unwrap();
    let mut c = Config::load(PathBuf::from(&root)).unwrap();
    c.secret_key = "kunci-uji".into();
    c
}

#[test]
fn cookie_bertanda_tangan_bolak_balik() {
    let c = cfg();
    let data = SessionData {
        uid: 7,
        uname: "admin".into(),
        role: "admin".into(),
        nama: None,
        exp: chrono::Utc::now().timestamp() + 60,
        ipwh: false,
        ipwhv: 0,
    };
    let raw = encode(&c, &data);
    assert_eq!(decode(&c, &raw).unwrap().uid, 7);
    let mut c2 = c.clone();
    c2.secret_key = "lain".into();
    assert!(decode(&c2, &raw).is_none());
    assert!(decode(&c, &format!("{raw}x")).is_none());
}

#[test]
fn sesi_kedaluwarsa_ditolak() {
    let c = cfg();
    let data = SessionData {
        uid: 1,
        uname: "a".into(),
        role: "kasir".into(),
        nama: None,
        exp: 1,
        ipwh: false,
        ipwhv: 0,
    };
    assert!(decode(&c, &encode(&c, &data)).is_none());
}
