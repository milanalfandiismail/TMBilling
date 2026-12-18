//! Agregasi 7 kategori data terarsip.

use serde_json::{json, Value};

use crate::repositories::{game, grup, member, menu, paket, pc, user};
use crate::state::AppState;

pub async fn get(st: &AppState) -> Result<Value, String> {
    let tz = crate::services::settings::settings_service::active_timezone(st).await;
    let g = grup::get_all(&st.pool, false)
        .await
        .map_err(|e| e.to_string())?;
    let p = pc::get_all(&st.pool, false, None, None)
        .await
        .map_err(|e| e.to_string())?;
    let pk = paket::get_all(&st.pool, false, None, None)
        .await
        .map_err(|e| e.to_string())?;
    let mut m = Vec::new();
    let mut offset = 0i64;
    const PAGE: i64 = 1_000;
    loop {
        let (rows, total) = member::get_paginated(
            &st.pool,
            member::Filter {
                q: None,
                grup_id: None,
                aktif_only: false,
            },
            "id",
            "asc",
            PAGE,
            offset,
        )
        .await
        .map_err(|e| e.to_string())?;
        let jumlah = rows.len() as i64;
        m.extend(rows);
        offset += jumlah;
        if jumlah < PAGE || offset >= total {
            break;
        }
    }
    let u = user::get_all(&st.pool, false)
        .await
        .map_err(|e| e.to_string())?;
    let gm = game::get_all(&st.pool, false, None, None, None, None, 0)
        .await
        .map_err(|e| e.to_string())?;
    let mn = menu::get_archived(&st.pool)
        .await
        .map_err(|e| e.to_string())?;

    let grup_arsip: Vec<Value> = g
        .iter()
        .filter(|x| !x.active())
        .map(|x| x.to_json())
        .collect();
    let pc_arsip: Vec<Value> = p
        .iter()
        .filter(|x| !x.active())
        .map(|x| x.to_json(None, None))
        .collect();
    let paket_arsip: Vec<Value> = pk
        .iter()
        .filter(|x| !x.active())
        .map(|x| x.to_json())
        .collect();
    let member_arsip: Vec<Value> = m
        .iter()
        .filter(|x| !x.aktif)
        .map(|x| {
            let info = g.iter().find(|gg| gg.id == x.grup_id);
            x.to_json(
                info.map(|gg| gg.nama.as_str()),
                info.and_then(|gg| gg.warna.as_deref()),
                x.waktu_tersimpan,
                &tz,
            )
        })
        .collect();
    let user_arsip: Vec<Value> = u
        .iter()
        .filter(|x| !x.active())
        .map(|x| x.to_json())
        .collect();
    let game_arsip: Vec<Value> = gm
        .iter()
        .filter(|x| !x.active())
        .map(|x| x.to_json())
        .collect();
    let menu_arsip: Vec<Value> = mn
        .iter()
        .filter(|x| !x.is_active)
        .map(|x| x.to_json())
        .collect();

    Ok(json!({
        "grup": grup_arsip,
        "pc": pc_arsip,
        "paket": paket_arsip,
        "member": member_arsip,
        "user": user_arsip,
        "game": game_arsip,
        "menu": menu_arsip,
    }))
}
