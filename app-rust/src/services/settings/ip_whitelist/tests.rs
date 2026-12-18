use super::*;

#[test]
fn cidr_dan_ip_tunggal_cocok() {
    let entries = vec!["192.168.1.10".to_string(), "10.0.0.0/8".to_string()];
    assert!(is_ip_whitelisted(&entries, "192.168.1.10"));
    assert!(is_ip_whitelisted(&entries, "10.9.9.9"));
    assert!(!is_ip_whitelisted(&entries, "192.168.1.11"));
    assert!(!is_ip_whitelisted(&entries, "bukan-ip"));
}

#[test]
fn validasi_entri_menolak_ipv6_dan_prefix_salah() {
    assert!(validate_entry("192.168.1.5").is_ok());
    assert!(validate_entry("10.0.0.0/8").is_ok());
    assert!(validate_entry("10.0.0.0/40").is_err());
    assert!(validate_entry("::1").is_err());
    assert!(validate_entry("").is_err());
}

#[test]
fn token_sesi_hanya_valid_bila_versi_sama() {
    assert!(is_session_token_valid(true, 2, 2));
    assert!(!is_session_token_valid(true, 1, 2));
    assert!(!is_session_token_valid(false, 2, 2));
}
