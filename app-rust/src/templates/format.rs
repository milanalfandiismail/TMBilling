/// `"{:,}".format(n)` Jinja: pemisah ribuan koma (template lalu mengganti ',' jadi '.').
pub(super) fn pisah_ribuan(angka: &str) -> String {
    let negatif = angka.starts_with('-');
    let digit: String = angka.chars().filter(char::is_ascii_digit).collect();
    let mut out = String::new();
    for (i, c) in digit.chars().enumerate() {
        if i > 0 && (digit.len() - i).is_multiple_of(3) {
            out.push(',');
        }
        out.push(c);
    }
    if negatif { format!("-{out}") } else { out }
}
