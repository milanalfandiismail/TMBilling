use super::validation::validasi_kode;
use crate::models::pc::Pc;
use crate::repositories::{grup as grup_repo, pc as pc_repo};
use crate::state::AppState;
use crate::utils::{logger, validators};
use serde_json::{json, Value};

pub async fn update(st: &AppState, id: i64, data: &Value, operator: &str) -> Result<Pc, String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;

    let mut kode = pc.kode.clone();
    if let Some(raw) = data.get("kode").and_then(Value::as_str) {
        let baru = validasi_kode(raw)?;
        if baru != pc.kode {
            if pc_repo::find_by_kode(&st.pool, &baru)
                .await
                .map_err(|e| e.to_string())?
                .is_some()
            {
                return Err(format!("Kode PC '{baru}' sudah digunakan"));
            }
            kode = baru;
        }
    }

    let mut grup_id = pc.grup_id;
    if let Some(nama_grup) = data.get("grup").and_then(Value::as_str) {
        let grup = grup_repo::find_by_nama(&st.pool, nama_grup.trim())
            .await
            .map_err(|e| e.to_string())?
            .ok_or("Grup tidak valid")?;
        grup_id = Some(grup.id);
    }

    let mut ip = pc.ip_address.clone();
    if data.get("ip_address").is_some() {
        let baru =
            validators::ip_address(data.get("ip_address").and_then(Value::as_str).unwrap_or(""))?;
        if let Some(ref baru) = baru {
            if Some(baru.clone()) != pc.ip_address
                && pc_repo::find_by_ip(&st.pool, baru)
                    .await
                    .map_err(|e| e.to_string())?
                    .is_some()
            {
                return Err(format!("IP Address '{baru}' sudah digunakan oleh PC lain"));
            }
        }
        ip = baru;
    }

    let mut mac = pc.mac_address.clone();
    if data.get("mac_address").is_some() {
        let baru = validators::mac_address(
            data.get("mac_address")
                .and_then(Value::as_str)
                .unwrap_or(""),
        )?;
        if let Some(ref baru) = baru {
            if Some(baru.clone()) != pc.mac_address
                && pc_repo::find_by_mac(&st.pool, baru)
                    .await
                    .map_err(|e| e.to_string())?
                    .is_some()
            {
                return Err(format!("MAC Address '{baru}' sudah digunakan oleh PC lain"));
            }
        }
        mac = baru;
    }

    let mut nama = pc.nama.clone();
    if let Some(raw) = data.get("nama").and_then(Value::as_str) {
        nama = Some(validators::text(raw, 1, 50, "Nama PC", false)?);
    }

    let _guard = st.write().await;
    sqlx::query("UPDATE pc SET kode = ?, nama = ?, ip_address = ?, mac_address = ?, grup_id = ? WHERE id = ?")
        .bind(&kode)
        .bind(&nama)
        .bind(&ip)
        .bind(&mac)
        .bind(grup_id)
        .bind(id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "EDIT_PC",
        &format!("Data PC {kode} diperbarui"),
        None,
        "",
        "",
        json!({"kode": kode, "nama": nama, "ip_address": ip, "mac_address": mac}),
    );
    st.pc_network.invalidate();
    pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "PC tidak ditemukan".into())
}

pub async fn update_position(st: &AppState, id: i64, data: &Value) -> Result<Pc, String> {
    let pc = pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("PC tidak ditemukan")?;
    let pos_x = validators::int_range(
        data.get("pos_x").unwrap_or(&Value::Null),
        -1,
        10000,
        "Posisi X",
    )?;
    let pos_y = validators::int_range(
        data.get("pos_y").unwrap_or(&Value::Null),
        -1,
        10000,
        "Posisi Y",
    )?;
    let _guard = st.write().await;
    sqlx::query("UPDATE pc SET pos_x = ?, pos_y = ? WHERE id = ?")
        .bind(pos_x)
        .bind(pos_y)
        .bind(pc.id)
        .execute(&st.pool)
        .await
        .map_err(|e| e.to_string())?;
    pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "PC tidak ditemukan".into())
}
