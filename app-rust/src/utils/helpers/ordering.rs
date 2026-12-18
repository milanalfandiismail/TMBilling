//! Pengurutan alami kode PC.

/// Urutkan "PC-2" sebelum "PC-10" (setara `natural_sort_key`).
pub fn natural_sort_key(code: &str) -> (Vec<u64>, String) {
    let mut numbers = Vec::new();
    let mut current = String::new();
    for ch in code.chars() {
        if ch.is_ascii_digit() {
            current.push(ch);
        } else {
            if !current.is_empty() {
                numbers.push(current.parse().unwrap_or(0));
                current.clear();
            }
        }
    }
    if !current.is_empty() {
        numbers.push(current.parse().unwrap_or(0));
    }
    (numbers, code.to_lowercase())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn urutan_natural_kode_pc() {
        let mut codes = vec!["PC-10", "PC-2", "PC-1"];
        codes.sort_by_key(|c| natural_sort_key(c));
        assert_eq!(codes, vec!["PC-1", "PC-2", "PC-10"]);
    }
}
