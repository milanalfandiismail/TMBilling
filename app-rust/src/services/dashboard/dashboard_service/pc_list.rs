use serde_json::{json, Map, Value};

use super::cache::{metrik, omzet};
use crate::repositories::pc as pc_repo;
use crate::state::AppState;

pub async fn pc_list(st: &AppState) -> Value {
    let pcs = pc_repo::get_all(&st.pool, true, None, None)
        .await
        .unwrap_or_default();
    let sesi = pc_repo::sesi_map(&st.pool).await.unwrap_or_default();
    let hw = metrik(&st.pool).await;
    let (billing, kantin) = omzet(st).await;
    let tz_name = crate::services::settings::settings_service::active_timezone(st).await;

    let mut daftar = Vec::with_capacity(pcs.len());
    let mut by_grup: Map<String, Value> = Map::new();
    let mut grup_meta: Map<String, Value> = Map::new();

    let mut urut = pcs;
    urut.sort_by(|a, b| {
        (
            a.grup_id.unwrap_or(0),
            crate::utils::helpers::natural_sort_key(&a.kode),
        )
            .cmp(&(
                b.grup_id.unwrap_or(0),
                crate::utils::helpers::natural_sort_key(&b.kode),
            ))
    });

    for pc in urut {
        let ringkas = sesi.get(&pc.id).cloned();
        let online = st.online.is_online(pc.id);
        let mismatch = st
            .mismatch
            .is_mismatch(&pc.ip_address.clone().unwrap_or_default());
        let status_koneksi = if mismatch {
            "api_key_mismatch"
        } else if online {
            "online"
        } else {
            "offline"
        };
        let mut item = pc.to_json(
            ringkas.as_ref(),
            crate::services::pc::pc_service::screenshot_time_tz(st, &pc.kode, &tz_name),
        );
        if let Value::Object(map) = &mut item {
            map.insert("online".into(), json!(online));
            map.insert("status_koneksi".into(), json!(status_koneksi));
            map.insert("api_key_mismatch".into(), json!(mismatch));
            let (window, nic, flag, desc) =
                hw.get(&pc.id).cloned().unwrap_or((None, None, 0, None));
            map.insert("active_window".into(), json!(window));
            map.insert("nic_speed".into(), json!(nic));
            map.insert("hardware_mismatch".into(), json!(flag != 0));
            map.insert("hardware_mismatch_desc".into(), json!(desc));
            map.insert(
                "is_admin".into(),
                json!(ringkas
                    .as_ref()
                    .map(|s| s.tipe.as_deref() == Some("admin"))
                    .unwrap_or(false)),
            );
            map.insert(
                "is_system".into(),
                json!(ringkas
                    .as_ref()
                    .map(|s| s.tipe.as_deref() == Some("admin")
                        && s.nama_guest.as_deref() == Some("SYSTEM"))
                    .unwrap_or(false)),
            );
            map.insert(
                "sesi_detail".into(),
                match &ringkas {
                    Some(s) => json!({
                        "id": s.id,
                        "tipe": s.tipe,
                        "nama": if s.tipe.as_deref() == Some("member") {
                            s.nama_member.clone().unwrap_or_else(|| "Member".into())
                        } else {
                            s.nama_guest.clone().unwrap_or_else(|| "Guest".into())
                        },
                        "nama_guest": s.nama_guest,
                        "nama_member": s.nama_member,
                        "member_nama": s.nama_member,
                        "waktu_tersimpan_awal": s.waktu_tersimpan_awal,
                        "is_afk": s.is_afk,
                        "mulai_pada": s.mulai_pada,
                        "durasi_beli_menit": s.durasi_beli_menit,
                        "sisa_menit": s.sisa_menit,
                        "sisa_waktu": s.sisa_menit,
                        "sisa_detik": s.sisa_detik,
                    }),
                    None => Value::Null,
                },
            );
        }
        let nama_grup = pc.grup_nama.clone().unwrap_or_else(|| "reguler".into());
        if let Some(arr) = by_grup
            .entry(nama_grup.clone())
            .or_insert_with(|| json!([]))
            .as_array_mut()
        {
            arr.push(item.clone())
        }
        grup_meta.insert(
            nama_grup,
            json!({"warna": pc.grup_warna.clone().unwrap_or_else(|| "#888888".into()),
                   "id": pc.grup_id.unwrap_or(0)}),
        );
        daftar.push(item);
    }

    json!({
        "pc_list": daftar,
        "by_grup": by_grup,
        "grup_meta": grup_meta,
        "omzet_hari_ini": billing + kantin,
        "omzet_billing": billing,
        "omzet_kantin": kantin,
    })
}
