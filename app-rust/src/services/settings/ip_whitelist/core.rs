use std::net::{IpAddr, Ipv4Addr};

fn ipv4_of(ip: &str) -> Option<Ipv4Addr> {
    match ip.parse::<IpAddr>() {
        Ok(IpAddr::V4(v4)) => Some(v4),
        Ok(IpAddr::V6(v6)) => v6.to_ipv4_mapped(),
        Err(_) => None,
    }
}

fn in_cidr(addr: Ipv4Addr, cidr: &str) -> bool {
    let (net, bits) = match cidr.split_once('/') {
        Some((net, bits)) => (net, bits.parse::<u32>().ok()),
        None => (cidr, Some(32)),
    };
    let (Some(bits), Ok(net)) = (bits, net.trim().parse::<Ipv4Addr>()) else {
        return false;
    };
    if bits > 32 {
        return false;
    }
    let mask = if bits == 0 {
        0
    } else {
        u32::MAX << (32 - bits)
    };
    (u32::from(addr) & mask) == (u32::from(net) & mask)
}

pub fn is_ip_whitelisted(entries: &[String], ip: &str) -> bool {
    match ipv4_of(ip) {
        Some(addr) => entries.iter().any(|e| in_cidr(addr, e.trim())),
        None => false,
    }
}

pub fn validate_entry(ip: &str) -> Result<String, String> {
    let raw = ip.trim();
    if raw.is_empty() {
        return Err("Alamat IP tidak boleh kosong".into());
    }
    let (net, bits) = match raw.split_once('/') {
        Some((net, bits)) => (net, Some(bits)),
        None => (raw, None),
    };
    if net.parse::<Ipv4Addr>().is_err() {
        return Err("Format alamat IP tidak valid (contoh: 192.168.1.100)".into());
    }
    if let Some(bits) = bits {
        match bits.parse::<u32>() {
            Ok(b) if b <= 32 => {}
            _ => return Err("Prefix CIDR harus antara 0 dan 32".into()),
        }
    }
    Ok(raw.to_string())
}

pub fn is_session_token_valid(
    session_auth_flag: bool,
    session_version: u32,
    current_version: u32,
) -> bool {
    session_auth_flag && session_version == current_version
}
