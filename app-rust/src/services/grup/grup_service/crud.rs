use super::common::{keterangan, validasi_nama, validasi_warna};
use crate::models::grup::Grup;
use crate::repositories::grup as grup_repo;
use crate::state::AppState;
use crate::utils::logger;
use serde_json::{json, Value};

pub async fn get_all(st: &AppState, aktif_only: bool) -> anyhow::Result<Vec<Grup>> {
    grup_repo::get_all(&st.pool, aktif_only).await
}

pub async fn create(st: &AppState, data: &Value, operator: &str) -> Result<Grup, String> {
    let nama = validasi_nama(data.get("nama").and_then(Value::as_str).unwrap_or(""))?;
    let warna = validasi_warna(data.get("warna").and_then(Value::as_str));
    let ket = keterangan(data)?;
    if grup_repo::find_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .is_some()
    {
        return Err("Grup sudah ada".into());
    }
    let _guard = st.write().await;
    sqlx::query("INSERT INTO grup (nama, warna, keterangan, aktif) VALUES (?, ?, ?, 1)")
        .bind(&nama)
        .bind(&warna)
        .bind(&ket)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "TAMBAH_GRUP",
        &format!("Grup baru: {nama}"),
        None,
        "",
        "",
        json!({"nama": nama, "keterangan": ket, "warna": warna}),
    );
    grup_repo::find_by_nama(&st.pool, &nama)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Grup tidak ditemukan".into())
}

pub async fn update(st: &AppState, id: i64, data: &Value, operator: &str) -> Result<Grup, String> {
    let grup = grup_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Grup tidak ditemukan")?;
    let nama = match data.get("nama") {
        Some(_) => {
            let nama = validasi_nama(data.get("nama").and_then(Value::as_str).unwrap_or(""))?;
            if nama != grup.nama.to_lowercase()
                && grup_repo::find_by_nama(&st.pool, &nama)
                    .await
                    .map_err(|e| e.to_string())?
                    .is_some()
            {
                return Err("Nama grup sudah digunakan oleh grup lain".into());
            }
            nama
        }
        None => grup.nama.clone(),
    };
    let ket = if data.get("keterangan").is_some() {
        Some(keterangan(data)?)
    } else {
        grup.keterangan.clone()
    };
    let warna = if data.get("warna").is_some() {
        validasi_warna(data.get("warna").and_then(Value::as_str))
    } else {
        grup.warna.clone().unwrap_or_else(|| "#888888".into())
    };
    let _guard = st.write().await;
    sqlx::query("UPDATE grup SET nama = ?, keterangan = ?, warna = ? WHERE id = ?")
        .bind(&nama)
        .bind(&ket)
        .bind(&warna)
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "EDIT_GRUP",
        &format!("Grup {nama} diupdate"),
        None,
        "",
        "",
        json!({"nama": nama, "keterangan": ket, "warna": warna}),
    );
    grup_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Grup tidak ditemukan".into())
}
