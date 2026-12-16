//! Server RouterOS palsu untuk pengujian klien MikroTik.
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};

fn write_word(sock: &mut TcpStream, word: &str) {
    let b = word.as_bytes();
    let len = b.len();
    assert!(len < 0x80, "kata uji terlalu panjang");
    sock.write_all(&[len as u8]).unwrap();
    sock.write_all(b).unwrap();
}

fn read_word(sock: &mut TcpStream) -> Option<String> {
    let mut first = [0u8; 1];
    sock.read_exact(&mut first).ok()?;
    let c = first[0];
    let len = if c & 0x80 == 0 {
        c as usize
    } else if c & 0xC0 == 0x80 {
        let mut b = [0u8; 1];
        sock.read_exact(&mut b).ok()?;
        (((c & 0x3F) as usize) << 8) | b[0] as usize
    } else {
        let mut b = [0u8; 2];
        sock.read_exact(&mut b).ok()?;
        (((c & 0x1F) as usize) << 16) | ((b[0] as usize) << 8) | b[1] as usize
    };
    if len == 0 {
        return Some(String::new());
    }
    let mut buf = vec![0u8; len];
    sock.read_exact(&mut buf).ok()?;
    Some(String::from_utf8_lossy(&buf).to_string())
}

/// Satu command klien = satu entri `commands`; tiap entri berisi daftar sentence balasan.
pub(super) fn fake_ros(
    commands: Vec<Vec<Vec<&'static str>>>,
) -> (u16, Arc<Mutex<Vec<Vec<String>>>>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let hits = Arc::new(Mutex::new(Vec::new()));
    let catat = hits.clone();
    std::thread::spawn(move || {
        let Ok((mut sock, _)) = listener.accept() else {
            return;
        };
        for sentences in commands {
            let mut words = Vec::new();
            loop {
                match read_word(&mut sock) {
                    Some(w) if w.is_empty() => break,
                    Some(w) => words.push(w),
                    None => return,
                }
            }
            catat.lock().unwrap().push(words);
            for sentence in sentences {
                for w in sentence {
                    write_word(&mut sock, w);
                }
                write_word(&mut sock, "");
            }
        }
    });
    (port, hits)
}
