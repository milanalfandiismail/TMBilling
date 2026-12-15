//! Klien protokol RouterOS API (socket murni) + sinkronisasi member hotspot.

use md5::{Digest, Md5};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::Duration;

pub struct Client {
    host: String,
    port: u16,
    username: String,
    password: String,
    sock: Option<TcpStream>,
}

fn encode_len(len: usize) -> Vec<u8> {
    if len < 0x80 {
        vec![len as u8]
    } else if len < 0x4000 {
        let l = len | 0x8000;
        vec![(l >> 8) as u8, l as u8]
    } else if len < 0x20_0000 {
        let l = len | 0xC0_0000;
        vec![(l >> 16) as u8, (l >> 8) as u8, l as u8]
    } else {
        let l = len | 0xE000_0000;
        vec![(l >> 24) as u8, (l >> 16) as u8, (l >> 8) as u8, l as u8]
    }
}

impl Client {
    pub fn new(host: &str, username: &str, password: &str, port: u16) -> Self {
        Self {
            host: host.to_string(),
            port,
            username: username.to_string(),
            password: password.to_string(),
            sock: None,
        }
    }

    fn write_word(sock: &mut TcpStream, word: &str) -> std::io::Result<()> {
        let b = word.as_bytes();
        sock.write_all(&encode_len(b.len()))?;
        sock.write_all(b)
    }

    fn read_len(sock: &mut TcpStream) -> std::io::Result<usize> {
        let mut c = [0u8; 1];
        sock.read_exact(&mut c)?;
        let c = c[0];
        let len = if c & 0x80 == 0 {
            c as usize
        } else if c & 0xC0 == 0x80 {
            let mut b1 = [0u8; 1];
            sock.read_exact(&mut b1)?;
            (((c & 0x3F) as usize) << 8) | b1[0] as usize
        } else if c & 0xE0 == 0xC0 {
            let mut rest = [0u8; 2];
            sock.read_exact(&mut rest)?;
            (((c & 0x1F) as usize) << 16) | ((rest[0] as usize) << 8) | rest[1] as usize
        } else {
            let mut rest3 = [0u8; 3];
            sock.read_exact(&mut rest3)?;
            (((c & 0x0F) as usize) << 24)
                | ((rest3[0] as usize) << 16)
                | ((rest3[1] as usize) << 8)
                | rest3[2] as usize
        };
        // Batasi panjang pesan MikroTik API maksimal 16 MB untuk mencegah alokasi memori berlebih
        if len > 16 * 1024 * 1024 {
            return Err(std::io::Error::new(
                std::io::ErrorKind::InvalidData,
                format!("Panjang kata MikroTik melebihi batas wajar: {len} byte"),
            ));
        }
        Ok(len)
    }

    fn talk(&mut self, words: &[String]) -> Result<Vec<Vec<String>>, String> {
        let sock = self.sock.as_mut().ok_or("Socket belum terhubung")?;
        for w in words {
            Self::write_word(sock, w).map_err(|e| e.to_string())?;
        }
        sock.write_all(&[0]).map_err(|e| e.to_string())?;
        let mut out: Vec<Vec<String>> = Vec::new();
        loop {
            let mut sentence: Vec<String> = Vec::new();
            loop {
                let len = Self::read_len(sock).map_err(|e| e.to_string())?;
                if len == 0 {
                    break;
                }
                let mut buf = vec![0u8; len];
                sock.read_exact(&mut buf).map_err(|e| e.to_string())?;
                sentence.push(String::from_utf8_lossy(&buf).to_string());
            }
            if sentence.is_empty() {
                break;
            }
            let akhir = sentence[0] == "!done" || sentence[0] == "!fatal";
            out.push(sentence);
            if akhir {
                break;
            }
        }
        Ok(out)
    }

    /// Login RouterOS 6.43+/7 (plain), fallback CHAP `=ret=` untuk RouterOS <6.43.
    pub fn login(&mut self) -> Result<(), String> {
        let addr = std::net::ToSocketAddrs::to_socket_addrs(&(self.host.as_str(), self.port))
            .map_err(|e| e.to_string())?
            .next()
            .ok_or_else(|| "MikroTik host tidak dapat di-resolve".to_string())?;
        let sock = TcpStream::connect_timeout(&addr, Duration::from_secs(5))
            .map_err(|e| e.to_string())?;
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

    pub fn add_user(
        &mut self,
        username: &str,
        password: &str,
        profile: &str,
    ) -> Result<(), String> {
        let res = self.talk(&[
            "/ip/hotspot/user/add".into(),
            format!("=name={username}"),
            format!("=password={password}"),
            format!("=profile={profile}"),
        ])?;
        if let Some(message) = trap_message(&res) {
            return Err(format!("Failed to add user: {message}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to add user: {other:?}")),
        }
    }
}

/// Pesan `=message=` dari `!trap`/`!fatal` pertama, bila ada.
fn trap_message(res: &[Vec<String>]) -> Option<String> {
    for sentence in res {
        if matches!(sentence.first().map(String::as_str), Some("!trap") | Some("!fatal")) {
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

/// Sinkronkan member satu per satu; kegagalan tidak menghentikan loop.
pub fn sync_members(client: &mut Client, members: &[String], profile: &str) -> (usize, usize) {
    let mut berhasil = 0;
    let mut gagal = 0;
    for nama in members {
        match client.add_user(nama, nama, profile) {
            Ok(()) => berhasil += 1,
            Err(e) => {
                gagal += 1;
                crate::utils::logger::rec(
                    "system",
                    "MIKROTIK_SYNC_FAIL",
                    &format!("Gagal menambah member {nama}: {e}"),
                );
            }
        }
    }
    (berhasil, gagal)
}

impl Client {
    /// `.id` user hotspot dari nama (None bila tidak ada).
    pub fn get_user(&mut self, username: &str) -> Result<Option<String>, String> {
        let res = self.talk(&[
            "/ip/hotspot/user/print".into(),
            format!("?name={username}"),
        ])?;
        if let Some(m) = trap_message(&res) {
            return Err(m);
        }
        Ok(res
            .iter()
            .find(|s| s.first().map(String::as_str) == Some("!re"))
            .and_then(|s| s.iter().find_map(|w| w.strip_prefix("=.id=").map(str::to_string))))
    }

    pub fn set_user_password(&mut self, id: &str, password: &str) -> Result<(), String> {
        let res = self.talk(&[
            "/ip/hotspot/user/set".into(),
            format!("=.id={id}"),
            format!("=password={password}"),
        ])?;
        if let Some(m) = trap_message(&res) {
            return Err(format!("Failed to set user: {m}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to set user: {other:?}")),
        }
    }

    pub fn remove_user(&mut self, id: &str) -> Result<(), String> {
        let res = self.talk(&["/ip/hotspot/user/remove".into(), format!("=.id={id}")])?;
        if let Some(m) = trap_message(&res) {
            return Err(format!("Failed to remove user: {m}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to remove user: {other:?}")),
        }
    }
}

/// Padanan `_sync_mikrotik` Python: sinkronkan satu user hotspot di latar belakang.
pub async fn sync_member(
    st: &crate::state::AppState,
    aksi: &'static str,
    username: String,
    password: Option<String>,
) {
    let Ok(cfg) = crate::repositories::mikrotik::get_instance(&st.pool).await else {
        return;
    };
    if !cfg.enabled {
        return;
    }
    let (Some(host), Some(user)) = (
        cfg.host.clone().filter(|h| !h.is_empty()),
        cfg.username.clone().filter(|u| !u.is_empty()),
    ) else {
        return;
    };
    let pass = cfg.password.clone().unwrap_or_default();
    let profile = cfg
        .hotspot_profile
        .clone()
        .unwrap_or_else(|| "default".into());
    let port = cfg.port as u16;
    tokio::task::spawn_blocking(move || {
        let mut c = Client::new(&host, &user, &pass, port);
        if let Err(e) = c.login() {
            crate::utils::logger::rec("system", "MIKROTIK_ERROR", &format!("Gagal login MikroTik: {e}"));
            return;
        }
        let hasil = match aksi {
            "add" => c.add_user(&username, password.as_deref().unwrap_or(&username), &profile),
            "update" => match password.as_deref() {
                Some(p) => c.get_user(&username).and_then(|u| match u {
                    Some(id) => c.set_user_password(&id, p),
                    None => Ok(()),
                }),
                None => Ok(()),
            },
            _ => c.get_user(&username).and_then(|u| match u {
                Some(id) => c.remove_user(&id),
                None => Ok(()),
            }),
        };
        if let Err(e) = hasil {
            crate::utils::logger::rec(
                "system",
                "MIKROTIK_ERROR",
                &format!("Gagal {aksi} user {username}: {e}"),
            );
        }
    });
}
