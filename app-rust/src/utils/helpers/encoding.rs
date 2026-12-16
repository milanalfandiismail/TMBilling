//! Dekode escape persen untuk data lama.

/// Dekode escape persen (mis. `%20` menjadi spasi) pada teks dari basis data lama.
pub fn persen_dekode(teks: &str) -> String {
    if !teks.contains('%') {
        return teks.to_string();
    }
    let b = teks.as_bytes();
    let mut hasil: Vec<u8> = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            let hi = (b[i + 1] as char).to_digit(16);
            let lo = (b[i + 2] as char).to_digit(16);
            if let (Some(h), Some(l)) = (hi, lo) {
                hasil.push((h * 16 + l) as u8);
                i += 3;
                continue;
            }
        }
        hasil.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&hasil).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_persen_dekode() {
        assert_eq!(persen_dekode("Es%20Kopi%20Good%20Day"), "Es Kopi Good Day");
        assert_eq!(persen_dekode("Es Kopi"), "Es Kopi");
        assert_eq!(persen_dekode("100%25"), "100%");
    }
}
