use std::collections::HashMap;
use std::sync::Arc;

use axum::extract::State;
use axum::response::Response;
use serde_json::{json, Value};

use super::shared::{dasar, gabung, grup_json, halaman};
use crate::state::AppState;

pub async fn landing(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/landing/index.html", ctx, "")
}

pub async fn paket(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    let grup = grup_json(&st).await;
    let paket: Vec<(String, i64, i64, i64, String)> = sqlx::query_as(
        "SELECT p.nama, p.durasi_menit, p.harga, p.kadaluarsa_hari, COALESCE(g.nama,'reguler')
         FROM paket p LEFT JOIN grup g ON g.id = p.grup_id
         WHERE p.aktif = 1 ORDER BY g.nama, p.harga",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    let groups: Vec<Value> = grup
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .map(|g| {
            let nama = g["nama"].as_str().unwrap_or("").to_string();
            let daftar: Vec<Value> = paket
                .iter()
                .filter(|p| p.4 == nama)
                .map(|p| {
                    json!({"nama": p.0, "durasi_menit": p.1, "harga": p.2, "kadaluarsa_hari": p.3})
                })
                .collect();
            let mut g = g;
            g["active_paket_list"] = Value::Array(daftar);
            g
        })
        .collect();
    gabung(&mut ctx, json!({"groups": groups}));
    halaman("public/paket/index.html", ctx, "")
}

pub async fn livepc(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    gabung(&mut ctx, json!({"groups": grup_json(&st).await}));
    halaman("public/livepc/index.html", ctx, "")
}

pub async fn games(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/game/index.html", ctx, "")
}

pub async fn tv(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/tv/index.html", ctx, "")
}

pub async fn tv_static(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/tv/static.html", ctx, "")
}

/// `/pc-status` publik: status meja tanpa membocorkan nama member.
pub async fn pc_status(State(st): State<Arc<AppState>>) -> Response {
    let mut baris: Vec<(i64, String, String, bool)> = sqlx::query_as(
        "SELECT pc.id, pc.kode, COALESCE(g.nama,'reguler'), pc.is_admin_mode
         FROM pc LEFT JOIN grup g ON g.id = pc.grup_id
         WHERE pc.aktif = 1",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    baris.sort_by_key(|r| crate::utils::helpers::natural_sort_key(&r.1));

    let sesi_aktif = crate::repositories::sesi::get_all_aktif(&st.pool)
        .await
        .unwrap_or_default();
    let mut by_pc: HashMap<i64, crate::models::sesi::Sesi> = HashMap::new();
    for s in sesi_aktif {
        if let Some(pc_id) = s.pc_id {
            by_pc.insert(pc_id, s);
        }
    }

    let now = crate::utils::time::now_db();
    let pcs: Vec<Value> = baris
        .into_iter()
        .map(|(pc_id, kode, grup, admin)| {
            let sesi = by_pc.get(&pc_id);
            let terpakai = sesi.is_some() || admin;
            let nama = if admin {
                "Admin / Teknisi"
            } else if let Some(s) = sesi {
                if s.tipe == "member" {
                    "Member"
                } else {
                    s.nama_guest.as_deref().unwrap_or("Guest")
                }
            } else {
                ""
            };
            let sisa_tampil = if admin {
                Some("ADMIN".to_string())
            } else {
                sesi.map(|s| {
                    let m = s.sisa_menit(now);
                    if m >= 60 {
                        format!("{}j {}m", m / 60, m % 60)
                    } else {
                        format!("{m}m")
                    }
                })
            };
            json!({
                "kode": kode,
                "grup": grup,
                "status": if terpakai { "terpakai" } else { "kosong" },
                "nama": nama,
                "sisa_waktu_display": sisa_tampil,
            })
        })
        .collect();
    crate::utils::http::json(200, json!(pcs))
}
