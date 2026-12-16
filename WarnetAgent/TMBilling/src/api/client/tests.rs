use super::*;

#[test]
fn qris_path_wins_over_absolute_url() {
    assert_eq!(
        qris_source(
            "http://192.168.1.2:7015",
            Some("/static/uploads/qris/a.png"),
            Some("https://x/y.png")
        ),
        Some("http://192.168.1.2:7015/static/uploads/qris/a.png".to_string())
    );
}

#[test]
fn qris_falls_back_to_url_when_path_missing() {
    assert_eq!(
        qris_source("http://srv", None, Some("/static/uploads/qris/a.png")),
        Some("http://srv/static/uploads/qris/a.png".to_string())
    );
    assert_eq!(
        qris_source("http://srv", None, Some("https://cdn.example.com/a.png")),
        Some("https://cdn.example.com/a.png".to_string())
    );
    assert_eq!(qris_source("http://srv", None, None), None);
}

#[test]
fn hash_64_hex_is_kept_lowercase() {
    let h = "A".repeat(64);
    assert_eq!(to_sha256_hash(&h), h.to_lowercase());
}

#[test]
fn plaintext_is_sha256_hashed() {
    assert_eq!(
        to_sha256_hash("abc"),
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
}

#[test]
fn emergency_only_when_status_and_name_match() {
    assert!(is_emergency_response("system", Some("SYSTEM")));
    assert!(!is_emergency_response("system", Some("Budi")));
    assert!(!is_emergency_response("aktif", Some("SYSTEM")));
}

#[test]
fn base_url_trailing_slash_is_trimmed() {
    assert_eq!(
        ApiClient::new("http://127.0.0.1:7015/", "k").base_url(),
        "http://127.0.0.1:7015"
    );
}
