use crate::models::paket::Paket;
use crate::repositories::grup as grup_repo;
use crate::repositories::paket as paket_repo;
use crate::services::paket::paket_service::common::{FIELD_DURASI, FIELD_HARGA, FIELD_KADALUARSA};
use crate::state::AppState;
use crate::utils::{logger, validators};
use serde_json::{json, Value};

pub async fn create(st: &AppState, data: &Value, operator: &str) -> Result<Paket, String> {
    let nama = validators::text(
        data.get("nama").and_then(Value::as_str).unwrap_or(""),
        2,
        50,
        "Nama paket",
        true,
    )?;
    let durasi = validators::int_range(
        data.get("durasi_menit").unwrap_or(&Value::Null),
        1,
        14400,
        FIELD_DURASI,
    )?;
    let harga = validators::int_range(
        data.get("harga").unwrap_or(&Value::Null),
        0,
        1_000_000_000,
        FIELD_HARGA,
    )?;
    let kadaluarsa = validators::int_range(
        data.get("kadaluarsa_hari").unwrap_or(&json!(30)),
        1,
        3650,
        FIELD_KADALUARSA,
    )?;
    if paket_repo::find_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err(format!("Paket dengan nama '{nama}' sudah ada"));
    }
    let grup_nama = data
        .get("grup")
        .and_then(Value::as_str)
        .unwrap_or("reguler");
    let grup = grup_repo::find_by_nama(&st.pool, grup_nama)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Grup '{grup_nama}' tidak ditemukan. Buat grupnya dulu bang."))?;

    let _guard = st.write().await;
    sqlx::query(
        "INSERT INTO paket (nama, durasi_menit, harga, kadaluarsa_hari, grup_id, aktif) VALUES (?, ?, ?, ?, ?, 1)",
    )
    .bind(&nama)
    .bind(durasi)
    .bind(harga)
    .bind(kadaluarsa)
    .bind(grup.id)
    .execute(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "TAMBAH_PAKET",
        &format!("Paket {nama} ({grup_nama}) berhasil dibuat"),
        None,
        "",
        "",
        json!({"nama": nama, "durasi_menit": durasi, "harga": harga, "kadaluarsa_hari": kadaluarsa, "grup": grup_nama}),
    );
    paket_repo::find_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Paket tidak ditemukan".into())
}
