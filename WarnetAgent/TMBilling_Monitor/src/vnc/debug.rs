use super::super::*;

pub(crate) fn obfuscate_vnc_password(password: &str) -> Vec<u8> {
    // DES Key standar TightVNC / WinVNC pada Registry Windows
    let des_key: [u8; 8] = [0xe8, 0x4a, 0xd6, 0x60, 0xc4, 0x72, 0x1a, 0xe0];

    // Password di-pad dengan null byte hingga 8 karakter
    let mut pass_bytes = [0u8; 8];
    let input_bytes = password.as_bytes();
    let len = std::cmp::min(input_bytes.len(), 8);
    pass_bytes[..len].copy_from_slice(&input_bytes[..len]);

    let key = GenericArray::from(des_key);
    let cipher = Des::new(&key);
    let mut block = GenericArray::from(pass_bytes);
    cipher.encrypt_block(&mut block);

    block.to_vec()
}

pub(crate) fn log_debug(msg: &str) {
    use std::fs::OpenOptions;
    use std::io::Write;
    use std::time::SystemTime;

    let now_str = match SystemTime::now().duration_since(SystemTime::UNIX_EPOCH) {
        Ok(d) => {
            let secs = d.as_secs();
            let hours = (secs / 3600) % 24;
            let mins = (secs / 60) % 60;
            let s = secs % 60;
            format!("{:02}:{:02}:{:02}", hours, mins, s)
        }
        Err(_) => "00:00:00".to_string(),
    };

    let log_line = format!("[{}] {}\n", now_str, msg);

    // 1. Prioritaskan folder exe saat ini agar portable
    if let Ok(mut exe_dir) = std::env::current_exe() {
        exe_dir.pop();
        let local_path = exe_dir.join("agent_debug.log");
        if let Ok(mut file) = OpenOptions::new()
            .create(true)
            .write(true)
            .append(true)
            .open(&local_path)
        {
            let _ = file.write_all(log_line.as_bytes());
            return;
        }
    }

    // 2. Fallback ke C:\TMBilling\agent_debug.log
    let primary_path = std::path::PathBuf::from(r"C:\TMBilling\agent_debug.log");
    if let Ok(mut file) = OpenOptions::new()
        .create(true)
        .write(true)
        .append(true)
        .open(&primary_path)
    {
        let _ = file.write_all(log_line.as_bytes());
        return;
    }

    // 3. Fallback ke folder Temp pengguna
    let mut temp_path = std::env::temp_dir();
    temp_path.push("tmb_agent_debug.log");
    if let Ok(mut file) = OpenOptions::new()
        .create(true)
        .write(true)
        .append(true)
        .open(&temp_path)
    {
        let _ = file.write_all(log_line.as_bytes());
    }
}
