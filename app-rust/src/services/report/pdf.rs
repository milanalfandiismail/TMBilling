//! PDF laporan (A4) memakai font bawaan PDF.
//! Baris yang memuat pemisah " | " digambar sebagai kolom rata, baris lain sebagai teks biasa.

use printpdf::*;

const MARGIN_X: f32 = 15.0;
const LEBAR_KONTEN: f32 = 267.0;
const ATAS: f32 = 200.0;
const BAWAH: f32 = 20.0;
const TINGGI_BARIS: f32 = 4.8;
const UKURAN_TABEL: f32 = 7.0;

fn tulis(
    doc: &PdfDocumentReference,
    halaman: (PdfPageIndex, PdfLayerIndex),
    font: &IndirectFontRef,
    teks: &str,
    ukuran: f32,
    x: f32,
    y: f32,
) {
    doc.get_page(halaman.0)
        .get_layer(halaman.1)
        .use_text(teks, ukuran, Mm(x), Mm(y), font);
}

fn lebar_teks(teks: &str, ukuran: f32) -> f32 {
    teks.chars().count() as f32 * ukuran * 0.5
}

fn garis(doc: &PdfDocumentReference, halaman: (PdfPageIndex, PdfLayerIndex), x1: f32, y1: f32, x2: f32, y2: f32) {
    let layer = doc.get_page(halaman.0).get_layer(halaman.1);
    layer.set_outline_color(Color::Greyscale(Greyscale::new(0.75, None)));
    layer.set_outline_thickness(0.4);
    layer.add_line(Line {
        points: vec![(Point::new(Mm(x1), Mm(y1)), false), (Point::new(Mm(x2), Mm(y2)), false)],
        is_closed: false,
    });
}

fn potong(teks: &str, maks: usize) -> String {
    if teks.chars().count() <= maks {
        return teks.to_string();
    }
    let mut hasil: String = teks.chars().take(maks.saturating_sub(1)).collect();
    hasil.push('\u{2026}');
    hasil
}

fn sel(baris: &str) -> Option<Vec<&str>> {
    if !baris.contains(" | ") {
        return None;
    }
    Some(baris.split(" | ").map(str::trim).collect())
}

fn rata_kanan(teks: &str) -> bool {
    let t = teks.trim();
    if t.starts_with("Rp ") {
        return true;
    }
    !t.is_empty()
        && t.chars()
            .all(|c| c.is_ascii_digit() || matches!(c, '.' | ',' | '-' | '(' | ')' | '%'))
}

fn lebar_kolom(baris: &[String], jumlah: usize) -> Vec<f32> {
    let mut maks = vec![5usize; jumlah];
    for b in baris {
        if let Some(cells) = sel(b) {
            if cells.len() != jumlah {
                continue;
            }
            for (i, c) in cells.iter().enumerate() {
                maks[i] = maks[i].max(c.chars().count().min(45));
            }
        }
    }
    let total = maks.iter().sum::<usize>().max(1) as f32;
    maks.iter()
        .map(|m| (*m as f32 / total) * LEBAR_KONTEN)
        .collect()
}
fn halaman_baru(
    doc: &PdfDocumentReference,
    halaman: &mut (PdfPageIndex, PdfLayerIndex),
    semua: &mut Vec<(PdfPageIndex, PdfLayerIndex)>,
    y: &mut f32,
) {
    *halaman = doc.add_page(Mm(297.0), Mm(210.0), "Lanjutan");
    semua.push(*halaman);
    *y = ATAS;
}

/// Susun PDF dari baris teks. Kosong bila font bawaan tidak tersedia.
pub fn render(judul: &str, subjudul: &str, baris: &[String]) -> Vec<u8> {
    let (doc, halaman_awal, layer_awal) = PdfDocument::new(judul, Mm(297.0), Mm(210.0), "Layer 1");
    let font = match doc.add_builtin_font(BuiltinFont::Helvetica) {
        Ok(f) => f,
        Err(_) => return Vec::new(),
    };
    let tebal = doc.add_builtin_font(BuiltinFont::HelveticaBold).ok();
    let font_judul = tebal.as_ref().unwrap_or(&font);

    let jumlah_kolom = baris
        .iter()
        .filter_map(|b| sel(b).map(|c| c.len()))
        .max()
        .unwrap_or(0);
    let lebar = if jumlah_kolom > 1 {
        lebar_kolom(baris, jumlah_kolom)
    } else {
        Vec::new()
    };

    let mut halaman = (halaman_awal, layer_awal);
    let mut semua = vec![(halaman_awal, layer_awal)];
    let mut y = ATAS;
    let mut header_done = false;

    tulis(&doc, halaman, font_judul, judul, 14.0, MARGIN_X, y);
    y -= 8.0;
    if !subjudul.is_empty() {
        tulis(&doc, halaman, &font, subjudul, 9.5, MARGIN_X, y);
        y -= 6.0;
    }

    for b in baris {
        if y < BAWAH {
            halaman_baru(&doc, &mut halaman, &mut semua, &mut y);
        }
        match sel(b).filter(|c| c.len() == jumlah_kolom && !lebar.is_empty()) {
            Some(cells) => {
                let font_baris = if header_done { &font } else { font_judul };
                let baris_pertama = !header_done;
                header_done = true;
                let atas = y + TINGGI_BARIS * 0.6;
                let bawah = y - TINGGI_BARIS * 0.4;
                if baris_pertama {
                    garis(&doc, halaman, MARGIN_X, atas, MARGIN_X + LEBAR_KONTEN, atas);
                }
                let mut x = MARGIN_X;
                garis(&doc, halaman, MARGIN_X, atas, MARGIN_X, bawah);
                for (i, c) in cells.iter().enumerate() {
                    let maks = ((lebar[i] * 72.0 / 25.4 / (UKURAN_TABEL * 0.5)) as usize).max(1);
                    let isi = potong(c, maks);
                    let x_sel = if rata_kanan(&isi) {
                        (x + lebar[i] - lebar_teks(&isi, UKURAN_TABEL)).max(x)
                    } else {
                        x
                    };
                    tulis(&doc, halaman, font_baris, &isi, UKURAN_TABEL, x_sel + 1.0, y);
                    x += lebar[i];
                    garis(&doc, halaman, x, atas, x, bawah);
                }
                garis(&doc, halaman, MARGIN_X, bawah, MARGIN_X + LEBAR_KONTEN, bawah);
            }
            None => tulis(&doc, halaman, &font, b, 9.0, MARGIN_X, y),
        }
        y -= TINGGI_BARIS;
    }

    let total = semua.len();
    for (i, h) in semua.iter().enumerate() {
        let teks = format!("Halaman {}/{}", i + 1, total);
        tulis(
            &doc,
            *h,
            &font,
            &teks,
            8.0,
            297.0 - MARGIN_X - lebar_teks(&teks, 8.0),
            12.0,
        );
    }

    doc.save_to_bytes().unwrap_or_default()
}
