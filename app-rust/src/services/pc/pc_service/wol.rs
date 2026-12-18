use std::net::UdpSocket;

/// Magic packet 6×0xFF + MAC×16 ke broadcast port 9 (plus directed subnet broadcast bila IP tersedia).
pub fn send_magic_packet(mac: &str) -> Result<(), String> {
    send_magic_packet_with_ip(mac, None)
}

pub fn send_magic_packet_with_ip(mac: &str, ip: Option<&str>) -> Result<(), String> {
    if mac.is_empty() {
        return Err("MAC Address tidak boleh kosong".into());
    }
    let bersih = mac.replace([':', '-'], "").to_uppercase();
    if bersih.len() != 12 || !bersih.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err(format!("Format MAC Address tidak valid: {mac}"));
    }
    let bytes: Vec<u8> = (0..6)
        .map(|i| u8::from_str_radix(&bersih[i * 2..i * 2 + 2], 16).unwrap_or(0))
        .collect();
    let mut packet = vec![0xFFu8; 6];
    for _ in 0..16 {
        packet.extend_from_slice(&bytes);
    }
    let socket = UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
    socket.set_broadcast(true).map_err(|e| e.to_string())?;
    socket
        .send_to(&packet, "255.255.255.255:9")
        .map_err(|_| "Gagal mengirim WOL packet ke semua interface".to_string())?;
    if let Some(raw_ip) = ip {
        if let Ok(addr) = raw_ip.trim().parse::<std::net::Ipv4Addr>() {
            if !addr.is_unspecified() && !addr.is_loopback() {
                let o = addr.octets();
                let _ =
                    socket.send_to(&packet, (std::net::Ipv4Addr::new(o[0], o[1], o[2], 255), 9));
            }
        }
    }
    Ok(())
}
