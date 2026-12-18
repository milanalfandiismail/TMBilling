use super::Client;
use std::io::{Read, Write};
use std::net::TcpStream;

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
    pub(super) fn write_word(sock: &mut TcpStream, word: &str) -> std::io::Result<()> {
        let b = word.as_bytes();
        sock.write_all(&encode_len(b.len()))?;
        sock.write_all(b)
    }

    pub(super) fn read_len(sock: &mut TcpStream) -> std::io::Result<usize> {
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

    pub(super) fn talk(&mut self, words: &[String]) -> Result<Vec<Vec<String>>, String> {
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
}
