use super::Client;
use md5::{Digest, Md5};
use std::net::TcpStream;
use std::time::Duration;

impl Client {
    /// Login RouterOS 6.43+/7 (plain), fallback CHAP `=ret=` untuk RouterOS <6.43.
    pub fn login(&mut self) -> Result<(), String> {
        let addr = std::net::ToSocketAddrs::to_socket_addrs(&(self.host.as_str(), self.port))
            .map_err(|e| e.to_string())?
            .next()
            .ok_or_else(|| "MikroTik host tidak dapat di-resolve".to_string())?;
        let sock =
            TcpStream::connect_timeout(&addr, Duration::from_secs(5)).map_err(|e| e.to_string())?;
        sock.set_read_timeout(Some(Duration::from_secs(5)))
            .map_err(|e| e.to_string())?;
        self.sock = Some(sock);
        let res = self.talk(&[
            "/login".into(),
            format!("=name={}", self.username),
            format!("=password={}", self.password),
        ])?;
        if let Some(message) = trap_message(&res) {
            return Err(format!("MikroTik Login failed: {message}"));
        }
        if let Some(challenge) = res.iter().flatten().find_map(|w| w.strip_prefix("=ret=")) {
            let response = chap_response(&self.password, challenge)?;
            let res = self.talk(&[
                "/login".into(),
                format!("=name={}", self.username),
                format!("=response=00{response}"),
            ])?;
            if let Some(message) = trap_message(&res) {
                return Err(format!("MikroTik Login failed: {message}"));
            }
            return match res.last().map(|s| s[0].as_str()) {
                Some("!done") => Ok(()),
                _ => Err(format!("MikroTik Login failed: {res:?}")),
            };
        }
        match res.last().map(|s| s[0].as_str()) {
            Some("!done") => Ok(()),
            _ => Err(format!("MikroTik Login failed: {res:?}")),
        }
    }

    pub fn test_connection(&mut self) -> (bool, String) {
        match self.login() {
            Ok(()) => (true, "Koneksi sukses".to_string()),
            Err(e) => (false, e),
        }
    }
}

/// Pesan `=message=` dari `!trap`/`!fatal` pertama, bila ada.
pub(super) fn trap_message(res: &[Vec<String>]) -> Option<String> {
    for sentence in res {
        if matches!(
            sentence.first().map(String::as_str),
            Some("!trap") | Some("!fatal")
        ) {
            return Some(
                sentence
                    .iter()
                    .find_map(|w| w.strip_prefix("=message=").map(str::to_string))
                    .unwrap_or_else(|| format!("{res:?}")),
            );
        }
    }
    None
}

fn chap_response(password: &str, challenge_hex: &str) -> Result<String, String> {
    let challenge = hex::decode(challenge_hex).map_err(|e| e.to_string())?;
    let mut hasher = Md5::new();
    hasher.update([0u8]);
    hasher.update(password.as_bytes());
    hasher.update(challenge);
    Ok(hex::encode(hasher.finalize()))
}
