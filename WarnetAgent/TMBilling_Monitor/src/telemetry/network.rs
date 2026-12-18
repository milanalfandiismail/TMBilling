use super::*;

// =========================================================================
// 3. DETEKSI IDENTITAS JARINGAN AKTIF NATIVE WIN32 (IP, MAC & SPEED LAN REAL-TIME)
// =========================================================================
pub(crate) fn get_active_network_telemetry() -> (String, String, String) {
    use std::net::Ipv4Addr;
    use winapi::shared::ws2def::AF_INET;
    use winapi::um::iphlpapi::GetAdaptersAddresses;
    use winapi::um::iptypes::{
        GAA_FLAG_SKIP_ANYCAST, GAA_FLAG_SKIP_DNS_SERVER, GAA_FLAG_SKIP_MULTICAST,
        IP_ADAPTER_ADDRESSES_LH,
    };

    let mut buf_len = 16384u32;
    let mut buf: Vec<u8> = vec![0u8; buf_len as usize];
    let flags = GAA_FLAG_SKIP_ANYCAST | GAA_FLAG_SKIP_MULTICAST | GAA_FLAG_SKIP_DNS_SERVER;

    let mut ret = unsafe {
        GetAdaptersAddresses(
            AF_INET as u32,
            flags,
            std::ptr::null_mut(),
            buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH,
            &mut buf_len,
        )
    };

    if ret == 111 {
        // ERROR_BUFFER_OVERFLOW
        buf.resize(buf_len as usize, 0);
        ret = unsafe {
            GetAdaptersAddresses(
                AF_INET as u32,
                flags,
                std::ptr::null_mut(),
                buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH,
                &mut buf_len,
            )
        };
    }

    if ret == 0 {
        let mut curr = buf.as_ptr() as *const IP_ADAPTER_ADDRESSES_LH;
        while !curr.is_null() {
            unsafe {
                let adapter = &*curr;
                // IfOperStatusUp = 1, IF_TYPE_SOFTWARE_LOOPBACK = 24
                if adapter.OperStatus == 1 && adapter.IfType != 24 {
                    let mac_len = adapter.PhysicalAddressLength as usize;
                    if mac_len == 6 {
                        let mac_bytes = &adapter.PhysicalAddress[..6];
                        let mac_str = format!(
                            "{:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X}",
                            mac_bytes[0],
                            mac_bytes[1],
                            mac_bytes[2],
                            mac_bytes[3],
                            mac_bytes[4],
                            mac_bytes[5]
                        );

                        let mut p_addr = adapter.FirstUnicastAddress;
                        while !p_addr.is_null() {
                            let uni = &*p_addr;
                            let lp_sock = uni.Address.lpSockaddr;
                            if !lp_sock.is_null() && (*lp_sock).sa_family == AF_INET as u16 {
                                let sin = lp_sock as *const winapi::shared::ws2def::SOCKADDR_IN;
                                let s_addr = u32::from_be(*(*sin).sin_addr.S_un.S_addr());
                                let ip_obj = Ipv4Addr::from(s_addr);
                                let ip_str = ip_obj.to_string();

                                if ip_str != "127.0.0.1" && !ip_str.starts_with("169.254.") {
                                    let speed_bps = adapter.TransmitLinkSpeed;
                                    let speed_str = if speed_bps >= 1_000_000_000 {
                                        format!("{:.1} Gbps", speed_bps as f64 / 1_000_000_000.0)
                                    } else if speed_bps >= 1_000_000 {
                                        format!("{} Mbps", speed_bps / 1_000_000)
                                    } else if speed_bps > 0 {
                                        format!("{} bps", speed_bps)
                                    } else {
                                        "Unknown".to_string()
                                    };

                                    return (ip_str, mac_str, speed_str);
                                }
                            }
                            p_addr = uni.Next;
                        }
                    }
                }
                curr = adapter.Next;
            }
        }
    }

    (
        "Unknown".to_string(),
        "Unknown".to_string(),
        "Unknown".to_string(),
    )
}

pub(crate) fn get_active_ip_and_mac() -> (String, String) {
    let (ip, mac, _) = get_active_network_telemetry();
    (ip, mac)
}

#[allow(dead_code)]
pub(crate) fn get_nic_speed() -> String {
    let (_, _, speed) = get_active_network_telemetry();
    speed
}
