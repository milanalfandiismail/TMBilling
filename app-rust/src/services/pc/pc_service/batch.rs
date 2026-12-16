use crate::repositories::{grup as grup_repo, pc as pc_repo};
use crate::state::AppState;
use crate::utils::logger;
use serde_json::{json, Value};
use std::net::Ipv4Addr;

async fn prepare_batch_plan(
    st: &AppState,
    data: &Value,
) -> Result<(Vec<(String, String)>, i64, String, String, String), String> {
    let prefix = data
        .get("prefix")
        .and_then(Value::as_str)
        .unwrap_or("PC")
        .trim()
        .to_uppercase();
    let prefix = prefix.trim_end_matches(['-', '_']).to_string();
    if prefix.chars().count() > 6 {
        return Err("Prefix Kode PC maksimal 6 karakter".into());
    }
    if !prefix.is_empty()
        && !prefix
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'))
    {
        return Err("Prefix Kode PC hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_)".into());
    }

    let angka = |key: &str, default: i64| -> Result<i64, String> {
        match data.get(key) {
            None => Ok(default),
            Some(v) => match v
                .as_i64()
                .or_else(|| v.as_str().and_then(|s| s.trim().parse().ok()))
            {
                Some(n) => Ok(n),
                None => Err("Nomor unit harus berupa angka valid".into()),
            },
        }
    };
    let start = angka("start_num", 1)?;
    let end = angka("end_num", 1)?;
    if start < 1 || end > 9999 || start.to_string().len() > 4 || end.to_string().len() > 4 {
        return Err("Nomor unit harus berada di antara 1 sampai 9999 (maksimal 4 digit)".into());
    }
    if start > end {
        return Err(format!(
            "Nomor awal ({start}) tidak boleh lebih besar dari nomor akhir ({end})"
        ));
    }
    let jumlah = end - start + 1;

    let grup_nama = data
        .get("grup")
        .and_then(Value::as_str)
        .unwrap_or("reguler")
        .trim()
        .to_string();
    let grup = grup_repo::find_by_nama(&st.pool, &grup_nama)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Grup {grup_nama} tidak ditemukan"))?;

    let ip_start = data
        .get("ip_start")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    let ip_end = data
        .get("ip_end")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    if ip_start.is_empty() {
        return Err("IP Address Awal wajib diisi".into());
    }
    if ip_end.is_empty() {
        return Err("IP Address Akhir wajib diisi".into());
    }
    let awal: Ipv4Addr = ip_start.parse().map_err(|_| {
        format!("Format IP Address Awal '{ip_start}' tidak valid (wajib format IPv4 X.X.X.X)")
    })?;
    let akhir: Ipv4Addr = ip_end.parse().map_err(|_| {
        format!("Format IP Address Akhir '{ip_end}' tidak valid (wajib format IPv4 X.X.X.X)")
    })?;
    let (awal_u, akhir_u) = (u32::from(awal), u32::from(akhir));
    if awal_u > akhir_u {
        return Err(format!(
            "IP Address Awal ({ip_start}) tidak boleh lebih besar dari IP Address Akhir ({ip_end})"
        ));
    }
    let ip_count = (akhir_u - awal_u) as i64 + 1;
    if ip_count != jumlah {
        let arah = if ip_count < jumlah {
            "kurang"
        } else {
            "lebih banyak"
        };
        return Err(format!(
            "Rentang IP Address ({ip_count} IP: {ip_start} s/d {ip_end}) {arah} dari jumlah unit PC yang akan didaftarkan ({jumlah} PC: unit {start} s/d {end}). Harap sesuaikan IP Address Akhir!"
        ));
    }

    let kode_untuk = |n: i64| {
        if prefix.is_empty() {
            n.to_string()
        } else {
            format!("{prefix}-{n}")
        }
    };

    // Fase 1: validasi seluruh kode & IP sebelum satu baris pun disimpan.
    let mut rencana: Vec<(String, String)> = Vec::new();
    for i in start..=end {
        let kode = kode_untuk(i);
        if kode.chars().count() > 11 {
            return Err(format!(
                "Kode PC '{kode}' melebihi batas maksimal 11 karakter"
            ));
        }
        let ip = Ipv4Addr::from(awal_u + (i - start) as u32).to_string();
        let kode_pc = pc_repo::find_by_kode(&st.pool, &kode)
            .await
            .map_err(|e| e.to_string())?;
        if let Some(pc) = &kode_pc {
            if pc.active() {
                return Err(format!("Kode PC {kode} sudah ada di database"));
            }
        }
        if let Some(ip_pc) = pc_repo::find_by_ip(&st.pool, &ip)
            .await
            .map_err(|e| e.to_string())?
        {
            if kode_pc.as_ref().map(|k| k.id) != Some(ip_pc.id) {
                return Err(format!(
                    "PC {kode} dengan IP {ip} bentrok dengan PC {}",
                    ip_pc.kode
                ));
            }
        }
        rencana.push((kode, ip));
    }

    Ok((rencana, grup.id, grup_nama, ip_start, ip_end))
}

pub async fn create_batch(
    st: &AppState,
    data: &Value,
    operator: &str,
) -> Result<Vec<String>, String> {
    let (rencana, grup_id, grup_nama, ip_start, ip_end) = prepare_batch_plan(st, data).await?;

    let _guard = st.write().await;
    let mut tx = st.pool.begin().await.map_err(|e| e.to_string())?;
    let mut added = Vec::new();
    for (kode, ip) in &rencana {
        sqlx::query(
            "INSERT INTO pc (kode, nama, ip_address, mac_address, grup_id, aktif) VALUES (?, ?, ?, NULL, ?, 1)              ON CONFLICT(kode) DO UPDATE SET nama = excluded.nama, ip_address = excluded.ip_address, grup_id = excluded.grup_id, aktif = 1",
        )
        .bind(kode)
        .bind(kode)
        .bind(ip)
        .bind(grup_id)
        .execute(&mut *tx)
        .await
        .map_err(|_| "Kode atau IP PC sudah dipakai".to_string())?;
        added.push(kode.clone());
    }
    tx.commit().await.map_err(|e| e.to_string())?;
    st.pc_network.invalidate();
    logger::audit_json(
        operator,
        "BATCH_PC",
        &format!(
            "Tambah {} PC via IP Range ({ip_start} - {ip_end})",
            added.len()
        ),
        None,
        "",
        "",
        json!({"jumlah_ditambahkan": added.len(), "daftar_kode": added, "grup": grup_nama, "ip_range": format!("{ip_start} - {ip_end}")}),
    );
    Ok(added)
}
