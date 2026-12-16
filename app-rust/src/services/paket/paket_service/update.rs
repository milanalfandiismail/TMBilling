use crate::models::paket::Paket;
use crate::repositories::grup as grup_repo;
use crate::repositories::paket as paket_repo;
use crate::services::paket::paket_service::common::{FIELD_DURASI, FIELD_HARGA, FIELD_KADALUARSA};
use crate::state::AppState;
use crate::utils::{logger, validators};
use serde_json::{json, Value};

pub async fn update(st: &AppState, id: i64, data: &Value, operator: &str) -> Result<Paket, String> {
    let paket = paket_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Paket tidak ditemukan")?;
    let mut perubahan = serde_json::Map::new();

    let mut nama = paket.nama.clone();
    if data.get("nama").is_some() {
        nama = validators::text(
            data.get("nama").and_then(Value::as_str).unwrap_or(""),
            2,
            50,
            "Nama paket",
            true,
        )?;
        if nama != paket.nama
            && paket_repo::find_by_nama_exclude(&st.pool, &nama, id)
                .await
                .map_err(|e| e.to_string())?
                .is_some()
        {
            return Err(format!("Nama paket '{nama}' sudah dipakai paket lain"));
        }
    }

    let grup_id = match data.get("grup").and_then(Value::as_str) {
        Some(nama_grup) => {
            let grup = grup_repo::find_by_nama(&st.pool, nama_grup)
                .await
                .map_err(|e| e.to_string())?
                .ok_or("Grup yang dipilih tidak valid")?;
            if paket.grup_id != Some(grup.id) {
                perubahan.insert(
                    "grup".into(),
                    json!({"lama": paket.grup_nama.clone(), "baru": grup.nama}),
                );
            }
            Some(grup.id)
        }
        None => paket.grup_id,
    };

    let durasi = match data.get("durasi_menit") {
        Some(_) => validators::int_range(
            data.get("durasi_menit").unwrap_or(&Value::Null),
            1,
            14400,
            FIELD_DURASI,
        )?,
        None => paket.durasi_menit,
    };
    let harga = match data.get("harga") {
        Some(_) => validators::int_range(
            data.get("harga").unwrap_or(&Value::Null),
            0,
            1_000_000_000,
            FIELD_HARGA,
        )?,
        None => paket.harga,
    };
    let kadaluarsa = match data.get("kadaluarsa_hari") {
        Some(_) => validators::int_range(
            data.get("kadaluarsa_hari").unwrap_or(&Value::Null),
            1,
            3650,
            FIELD_KADALUARSA,
        )?,
        None => paket.kadaluarsa_hari.unwrap_or(30),
    };
    let aktif = match data.get("aktif") {
        Some(v) => {
            let flag = match v {
                Value::Bool(b) => *b,
                Value::Number(n) => n.as_i64().unwrap_or(0) != 0,
                Value::String(s) => {
                    matches!(s.trim().to_lowercase().as_str(), "true" | "1" | "yes")
                }
                _ => false,
            };
            if flag != paket.active() {
                perubahan.insert(
                    "aktif".into(),
                    json!({"lama": paket.active(), "baru": flag}),
                );
            }
            if flag {
                1
            } else {
                0
            }
        }
        None => {
            if paket.active() {
                1
            } else {
                0
            }
        }
    };

    let _guard = st.write().await;
    sqlx::query(
        "UPDATE paket SET nama = ?, grup_id = ?, durasi_menit = ?, harga = ?, kadaluarsa_hari = ?, aktif = ? WHERE id = ?",
    )
    .bind(&nama)
    .bind(grup_id)
    .bind(durasi)
    .bind(harga)
    .bind(kadaluarsa)
    .bind(aktif)
    .bind(id)
    .execute(&st.pool)
    .await
    .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "EDIT_PAKET",
        &format!("Data paket {nama} diperbarui"),
        None,
        "",
        "",
        Value::Object(perubahan),
    );
    paket_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Paket tidak ditemukan".into())
}
