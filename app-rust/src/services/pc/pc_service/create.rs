use super::validation::validasi_kode;
use crate::models::pc::Pc;
use crate::repositories::{grup as grup_repo, pc as pc_repo};
use crate::state::AppState;
use crate::utils::{logger, validators};
use serde_json::{json, Value};

pub async fn create(st: &AppState, data: &Value, operator: &str) -> Result<Pc, String> {
    let kode = validasi_kode(data.get("kode").and_then(Value::as_str).unwrap_or(""))?;
    let existing = pc_repo::find_by_kode(&st.pool, &kode)
        .await
        .map_err(|e| e.to_string())?;
    if let Some(pc) = &existing {
        if pc.active() {
            return Err(format!("PC dengan kode {kode} sudah ada"));
        }
    }

    let ip = validators::ip_address(data.get("ip_address").and_then(Value::as_str).unwrap_or(""))?;
    if let Some(ref ip) = ip {
        let bentrok = match &existing {
            Some(pc) => pc_repo::find_ip_exclude(&st.pool, ip, pc.id).await,
            None => pc_repo::find_by_ip(&st.pool, ip).await,
        }
        .map_err(|e| e.to_string())?;
        if bentrok.is_some() {
            return Err(format!("IP Address '{ip}' sudah digunakan oleh PC lain"));
        }
    }

    let mac = validators::mac_address(
        data.get("mac_address")
            .and_then(Value::as_str)
            .unwrap_or(""),
    )?;
    if let Some(ref mac) = mac {
        let bentrok = match &existing {
            Some(pc) => pc_repo::find_mac_exclude(&st.pool, mac, pc.id).await,
            None => pc_repo::find_by_mac(&st.pool, mac).await,
        }
        .map_err(|e| e.to_string())?;
        if bentrok.is_some() {
            return Err(format!("MAC Address '{mac}' sudah digunakan oleh PC lain"));
        }
    }

    let grup_nama = data
        .get("grup")
        .and_then(Value::as_str)
        .unwrap_or("reguler")
        .trim()
        .to_string();
    let grup = grup_repo::find_by_nama(&st.pool, &grup_nama)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Grup '{grup_nama}' tidak ditemukan. Buat dulu di menu Grup."))?;

    let nama_raw = data
        .get("nama")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    let nama = validators::text(
        if nama_raw.is_empty() {
            &kode
        } else {
            &nama_raw
        },
        1,
        50,
        "Nama PC",
        false,
    )?;

    let _guard = st.write().await;
    let id = match &existing {
        Some(pc) => {
            sqlx::query("UPDATE pc SET aktif = 1, nama = ?, ip_address = ?, mac_address = ?, grup_id = ? WHERE id = ?")
                .bind(&nama)
                .bind(&ip)
                .bind(&mac)
                .bind(grup.id)
                .bind(pc.id)
                .execute(&st.pool)
                .await
                .map_err(|e| e.to_string())?;
            pc.id
        }
        None => {
            let res = sqlx::query("INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif) VALUES (?, ?, ?, ?, ?, 1)")
                .bind(&kode)
                .bind(&nama)
                .bind(&ip)
                .bind(&mac)
                .bind(grup.id)
                .execute(&st.pool)
                .await
                .map_err(|e| e.to_string())?;
            res.last_insert_rowid()
        }
    };

    logger::audit_json(
        operator,
        "TAMBAH_PC",
        &format!("PC {kode} ({grup_nama}) didaftarkan"),
        None,
        "",
        "",
        json!({"kode": kode, "nama": nama, "ip_address": ip, "mac_address": mac, "grup": grup_nama}),
    );
    st.pc_network.invalidate();
    pc_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "PC tidak ditemukan".into())
}
