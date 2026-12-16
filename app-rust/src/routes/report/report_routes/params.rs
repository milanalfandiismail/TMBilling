use serde::Deserialize;

#[derive(Deserialize)]
pub struct LaporanQuery {
    pub tanggal: Option<String>,
    pub kasir_id: Option<String>,
    pub metode_pembayaran: Option<String>,
    pub page: Option<i64>,
    pub per_page: Option<i64>,
    pub q: Option<String>,
}

#[derive(Deserialize)]
pub struct LogQuery {
    pub filter: Option<String>,
    pub kategori: Option<String>,
    pub limit: Option<usize>,
}

#[derive(Deserialize)]
pub struct ClearBody {
    pub archive: Option<bool>,
}
