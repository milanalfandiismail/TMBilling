use sha2::{Digest, Sha256};

pub(crate) fn deobfuscate(hex_input: &str) -> String {
    let key = b"TMBillingSecretKey2026SecureObfuscation";
    let mut bytes = Vec::new();
    for i in (0..hex_input.len()).step_by(2) {
        if i + 2 <= hex_input.len() {
            if let Ok(b) = u8::from_str_radix(&hex_input[i..i + 2], 16) {
                bytes.push(b ^ key[(i / 2) % key.len()]);
            }
        }
    }
    String::from_utf8(bytes).unwrap_or_default()
}

pub(crate) fn is_obfuscated(input: &str) -> bool {
    let input = input.trim();
    if input.is_empty() || !input.len().is_multiple_of(2) {
        return false;
    }
    if !input.chars().all(|c| c.is_ascii_hexdigit()) {
        return false;
    }
    let deobf = deobfuscate(input);
    if deobf.is_empty() {
        return false;
    }
    deobf.chars().all(|c| c.is_ascii() && !c.is_control())
}

pub(crate) fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    format!("{:x}", hasher.finalize())
}

pub(crate) fn to_sha256_hash(val: &str) -> String {
    let val = val.trim();
    // Sudah berupa SHA256 hash (64 hex chars) — return as-is
    if val.len() == 64 && val.chars().all(|c| c.is_ascii_hexdigit()) {
        return val.to_lowercase();
    }
    // Plain text — hash langsung (emergency creds tidak di-XOR-obfuscate)
    sha256_hex(val)
}
